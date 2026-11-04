"use client";
import { type FC, useState } from "react";
import scss from "./Banner.module.scss";
import { useQueryClient } from "@tanstack/react-query";
import {
  getGetBannerMyQueryKey,
  useGetBannerMy,
  usePatchBannerIdCancel,
  usePostBannerStoreId,
} from "@/src/api/generated/endpoints/banner/banner";
import ConfirmModal from "@/src/components/ui/ConfirmModal";
import { apiErrorMessage } from "@/src/lib/api-error";
import {
  bannerDisplayStatus,
  canCancelBanner,
  type BannerDisplayStatus,
} from "@/src/lib/banner-status";
import {
  bannerFormError,
  buildBannerPayload,
  promotionLabel,
  type BannerFormState,
  type PromotionChoice,
} from "@/src/lib/banner-form";
import { useGetCommodityMyProducts } from "@/src/api/generated/endpoints/product/product";
import { usePostUploadFile } from "@/src/api/generated/endpoints/upload/upload";
import { useCurrentSeller } from "@/src/hooks/use-current-seller";
import type { BannerTheme } from "@/src/api/generated/models";
import {
  Plus,
  Megaphone,
  Calendar,
  Package,
  CheckCircle,
  Clock,
  XCircle,
  Tag,
  Layers,
  X,
} from "lucide-react";
import toast from "react-hot-toast";

const PROMOTION_LABELS: Record<PromotionChoice, string> = {
  PERCENT: "Скидка %",
  FIXED_PRICE: "Фикс. цена",
  NONE: "Без скидки",
};

const THEMES: { value: BannerTheme; label: string; swatch: string }[] = [
  { value: "RED", label: "Красная", swatch: "#ef4444" },
  { value: "DARK", label: "Тёмная", swatch: "#18181b" },
  { value: "LIGHT", label: "Светлая", swatch: "#e5e7eb" },
  { value: "ACCENT", label: "Фирменная", swatch: "#5533eb" },
];

const themeSwatch = (theme?: BannerTheme) =>
  THEMES.find((t) => t.value === theme)?.swatch ?? THEMES[0].swatch;

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("ru-RU", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

const statusMeta: Record<BannerDisplayStatus, { label: string; cls: string; icon: typeof CheckCircle }> = {
  ACTIVE: { label: "Активен", cls: scss.approved, icon: CheckCircle },
  AWAITING_PAYMENT: { label: "Ожидает оплаты", cls: scss.pending, icon: Clock },
  PENDING: { label: "На проверке", cls: scss.pending, icon: Clock },
  REJECTED: { label: "Отклонён", cls: scss.rejected, icon: XCircle },
  FINISHED: { label: "Завершён", cls: scss.pending, icon: Calendar },
};

const defaultForm = (): BannerFormState => ({
  title: "",
  subtitle: "",
  imageUrl: "",
  theme: "RED",
  promotionType: "PERCENT",
  value: "",
  endAt: "",
  productIds: [],
  promoCode: "",
});

const BannerPage: FC = () => {
  const { data: seller } = useCurrentSeller();
  const storeId = (seller?.user?.stores?.[0] as any)?.id as number | undefined;

  const queryClient = useQueryClient();
  const { data: myBanners } = useGetBannerMy();
  const { mutate: cancelBanner, isPending: canceling } = usePatchBannerIdCancel();
  const { data: productsData } = useGetCommodityMyProducts();
  const { mutate: createBanner, isPending } = usePostBannerStoreId();
  const { mutateAsync: uploadFile, isPending: imageUploading } = usePostUploadFile();

  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<BannerFormState>(defaultForm());
  const [bannerToCancel, setBannerToCancel] = useState<number | null>(null);

  const banners = myBanners?.banners ?? [];
  const products = productsData?.products ?? [];

  const displayStatuses = banners.map((b) => bannerDisplayStatus(b));
  const counts = {
    all: banners.length,
    active: displayStatuses.filter((s) => s === "ACTIVE").length,
    pending: displayStatuses.filter((s) => s === "PENDING" || s === "AWAITING_PAYMENT").length,
    rejected: displayStatuses.filter((s) => s === "REJECTED").length,
  };

  const refreshBanners = () =>
    queryClient.invalidateQueries({ queryKey: getGetBannerMyQueryKey() });

  const handleCancelBanner = () => {
    if (bannerToCancel === null) return;
    const id = bannerToCancel;
    setBannerToCancel(null);
    cancelBanner(
      { id },
      {
        onSuccess: () => {
          toast.success("Баннер отменён");
          refreshBanners();
        },
        onError: (error) => toast.error(apiErrorMessage(error, "Не удалось отменить баннер")),
      },
    );
  };

  const update = <K extends keyof BannerFormState>(key: K, val: BannerFormState[K]) =>
    setForm((f) => ({ ...f, [key]: val }));

  const toggleProduct = (id: number) => {
    setForm((f) => ({
      ...f,
      productIds: f.productIds.includes(id)
        ? f.productIds.filter((x) => x !== id)
        : [...f.productIds, id],
    }));
  };

  const handleImageChange = async (file: File | undefined) => {
    if (!file) return;
    try {
      const { url } = await uploadFile({ data: { file } });
      update("imageUrl", url ?? "");
    } catch (error) {
      toast.error(apiErrorMessage(error, "Не удалось загрузить картинку"));
    }
  };

  const handleSubmit = () => {
    if (!storeId) {
      toast.error("Магазин не найден");
      return;
    }
    const formError = bannerFormError(form);
    if (formError) {
      toast.error(formError);
      return;
    }

    createBanner(
      { storeId, data: buildBannerPayload(form) },
      {
        onSuccess: () => {
          toast.success("Баннер отправлен на проверку");
          refreshBanners();
          setShowModal(false);
          setForm(defaultForm());
        },
        onError: (e: any) =>
          toast.error(e?.response?.data?.message ?? "Ошибка при создании"),
      },
    );
  };

  return (
    <div className={scss.Banners}>
      <div className="container">
        {/* Header */}
        <div className={scss.pageHeader}>
          <div className={scss.left}>
            <h1>Баннеры</h1>
            <p>Рекламные размещения вашего магазина</p>
          </div>
          <button className={scss.createBtn} onClick={() => setShowModal(true)}>
            <Plus size={14} />
            Создать баннер
          </button>
        </div>

        {/* Stats */}
        <div className={scss.statsStrip}>
          <div className={scss.statPill}>
            <Layers size={16} color="#888" />
            <div>
              <div className={scss.statCount}>{counts.all}</div>
              <div className={scss.statLabel}>Всего</div>
            </div>
          </div>
          <div className={`${scss.statPill} ${scss.active}`}>
            <CheckCircle size={16} color="#16a34a" />
            <div>
              <div className={scss.statCount}>{counts.active}</div>
              <div className={scss.statLabel}>Активных</div>
            </div>
          </div>
          <div className={`${scss.statPill} ${scss.pending}`}>
            <Clock size={16} color="#d97706" />
            <div>
              <div className={scss.statCount}>{counts.pending}</div>
              <div className={scss.statLabel}>На проверке</div>
            </div>
          </div>
          <div className={`${scss.statPill} ${scss.rejected}`}>
            <XCircle size={16} color="#dc2626" />
            <div>
              <div className={scss.statCount}>{counts.rejected}</div>
              <div className={scss.statLabel}>Отклонено</div>
            </div>
          </div>
        </div>

        {/* Banner grid */}
        <div className={scss.bannerGrid}>
          {banners.length === 0 ? (
            <div className={scss.empty}>
              <div className={scss.emptyIcon}>
                <Megaphone size={24} />
              </div>
              <h3>Нет баннеров</h3>
              <p>Создайте первый рекламный баннер, чтобы привлечь покупателей</p>
              <button
                className={scss.createBtn}
                onClick={() => setShowModal(true)}
              >
                <Plus size={14} />
                Создать баннер
              </button>
            </div>
          ) : (
            banners.map((banner) => {
              const s = statusMeta[bannerDisplayStatus(banner)];
              const Icon = s.icon;
              return (
                <div key={banner.id} className={scss.bannerCard}>
                  <div className={scss.bannerTop}>
                    <div
                      className={scss.colorDot}
                      style={{ background: themeSwatch(banner.theme) }}
                    />
                    <p className={scss.bannerTitle}>{banner.title}</p>
                    <p className={scss.bannerAccent}>{banner.subtitle}</p>
                    <span className={`${scss.statusBadge} ${s.cls}`}>
                      <Icon size={11} />
                      {s.label}
                    </span>
                  </div>

                  <div className={scss.bannerMeta}>
                    <span className={scss.metaChip}>
                      <Tag size={11} />
                      {promotionLabel(banner.promotion)}
                    </span>
                    <span className={scss.metaChip}>
                      <Package size={11} />
                      {banner.promotion?.products?.length ?? 0} товаров
                    </span>
                  </div>

                  <div className={scss.bannerFoot}>
                    <span>
                      <Calendar size={11} style={{ marginRight: 4, verticalAlign: "middle" }} />
                      до {fmtDate(banner.slot?.endAt ?? "")}
                    </span>
                  </div>

                  {banner.rejectReason && (
                    <p className={scss.rejectReason}>Причина: {banner.rejectReason}</p>
                  )}

                  {canCancelBanner(banner) && (
                    <button
                      className={scss.cancelBanner}
                      type="button"
                      disabled={canceling}
                      onClick={() => setBannerToCancel(banner.id ?? null)}
                    >
                      Отменить баннер
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Create modal */}
      {showModal && (
        <div className={scss.overlay} onClick={() => setShowModal(false)}>
          <div className={scss.modal} onClick={(e) => e.stopPropagation()}>
            <div className={scss.modalHead}>
              <h2>Новый баннер</h2>
              <button onClick={() => setShowModal(false)}>
                <X size={16} />
              </button>
            </div>

            <div className={scss.modalBody}>
              <div className={scss.field}>
                <label htmlFor="banner-title">Заголовок *</label>
                <input
                  id="banner-title"
                  placeholder="Летняя распродажа"
                  value={form.title}
                  onChange={(e) => update("title", e.target.value)}
                />
              </div>

              <div className={scss.field}>
                <label htmlFor="banner-subtitle">Подзаголовок</label>
                <textarea
                  id="banner-subtitle"
                  placeholder="Подробнее об акции..."
                  value={form.subtitle}
                  onChange={(e) => update("subtitle", e.target.value)}
                />
              </div>

              <div className={scss.field}>
                <label>Скидка *</label>
                <div className={scss.promoTabs}>
                  {(Object.keys(PROMOTION_LABELS) as PromotionChoice[]).map((t) => (
                    <button
                      key={t}
                      type="button"
                      className={`${scss.promoTab} ${form.promotionType === t ? scss.activeTab : ""}`}
                      onClick={() => update("promotionType", t)}
                    >
                      {PROMOTION_LABELS[t]}
                    </button>
                  ))}
                </div>
              </div>

              {form.promotionType !== "NONE" && (
                <div className={scss.field}>
                  <label htmlFor="banner-value">
                    {form.promotionType === "PERCENT" ? "Скидка % (1–90)" : "Цена по акции (сом)"}
                  </label>
                  <input
                    id="banner-value"
                    type="number"
                    min={1}
                    max={form.promotionType === "PERCENT" ? 90 : undefined}
                    placeholder={form.promotionType === "PERCENT" ? "20" : "9990"}
                    value={form.value}
                    onChange={(e) => update("value", e.target.value)}
                  />
                </div>
              )}

              <div className={scss.field}>
                <label htmlFor="banner-end">Дата окончания *</label>
                <input
                  id="banner-end"
                  type="datetime-local"
                  value={form.endAt}
                  onChange={(e) => update("endAt", e.target.value)}
                />
              </div>

              <div className={scss.field}>
                <label>Тема баннера</label>
                <div className={scss.colorRow}>
                  {THEMES.map((t) => (
                    <button
                      key={t.value}
                      type="button"
                      title={t.label}
                      aria-label={t.label}
                      aria-pressed={form.theme === t.value}
                      className={`${scss.colorSwatch} ${form.theme === t.value ? scss.selected : ""}`}
                      style={{ background: t.swatch }}
                      onClick={() => update("theme", t.value)}
                    />
                  ))}
                </div>
              </div>

              <div className={scss.field}>
                <label htmlFor="banner-image">Картинка (необязательно)</label>
                <input
                  id="banner-image"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  disabled={imageUploading}
                  onChange={(e) => handleImageChange(e.target.files?.[0])}
                />
                {form.imageUrl && (
                  <button
                    type="button"
                    className={scss.promoTab}
                    onClick={() => update("imageUrl", "")}
                  >
                    Убрать картинку
                  </button>
                )}
              </div>

              {form.promotionType !== "NONE" && (
                <div className={scss.field}>
                  <label>Товары * ({form.productIds.length} выбрано)</label>
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: 6,
                      maxHeight: 160,
                      overflowY: "auto",
                    }}
                  >
                    {products.map((p: any) => {
                      const sel = form.productIds.includes(p.id);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          className={`${scss.promoTab} ${sel ? scss.activeTab : ""}`}
                          onClick={() => toggleProduct(p.id)}
                        >
                          {p.title?.slice(0, 22)}
                          {p.title?.length > 22 ? "…" : ""}
                        </button>
                      );
                    })}
                    {products.length === 0 && (
                      <span style={{ fontSize: 12, color: "#888" }}>
                        Нет доступных товаров
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Promo code */}
              <div className={scss.field}>
                <label>Промокод (необязательно)</label>
                <input
                  placeholder="SUMMER10"
                  value={form.promoCode}
                  onChange={(e) => update("promoCode", e.target.value)}
                />
              </div>
            </div>

            <div className={scss.modalFoot}>
              <button
                className={scss.cancelBtn}
                onClick={() => setShowModal(false)}
              >
                Отмена
              </button>
              <button
                className={scss.submitBtn}
                onClick={handleSubmit}
                disabled={isPending || imageUploading}
              >
                {isPending ? "Создание..." : "Создать баннер"}
              </button>
            </div>
          </div>
        </div>
      )}
      <ConfirmModal
        open={bannerToCancel !== null}
        title="Отменить баннер?"
        message="Скидка на товары будет снята. Использованный промокод не вернётся."
        confirmLabel="Да, отменить"
        cancelLabel="Не отменять"
        variant="warning"
        onConfirm={handleCancelBanner}
        onCancel={() => setBannerToCancel(null)}
      />
    </div>
  );
};

export default BannerPage;
