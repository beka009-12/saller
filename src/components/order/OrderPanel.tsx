'use client';
import { FC, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Package, SendHorizontal, CheckCheck, XCircle, Ban } from 'lucide-react';
import {
  usePatchShopsOrdersOrderIdAdvance,
  usePatchShopsOrdersOrderIdCancel,
  usePatchShopsOrdersOrderIdTracking,
  getGetShopsOrdersQueryKey,
} from '@/src/api/generated/endpoints/shops/shops';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import type { ShopOrder } from './OrderListItem';
import scss from './OrderPanel.module.scss';
import ConfirmModal from '@/src/components/ui/ConfirmModal';
import { apiErrorMessage } from '@/src/lib/api-error';
import { getOrderActions, ORDER_STATUS_LABEL } from '@/src/lib/order-actions';

const fmt = (n: number) =>
  new Intl.NumberFormat('ru-KG', { style: 'currency', currency: 'KGS', maximumFractionDigits: 0 }).format(n);

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleString('ru-RU', { day: '2-digit', month: 'long', hour: '2-digit', minute: '2-digit' });

const smooth: [number, number, number, number] = [0.22, 1, 0.36, 1];

const SUMMARY_QUERY_KEY = ['/shops/orders/summary'];

function useRefreshOrders() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: getGetShopsOrdersQueryKey() });
    queryClient.invalidateQueries({ queryKey: SUMMARY_QUERY_KEY });
  };
}

const TrackingForm: FC<{ orderId: number; initial: string }> = ({ orderId, initial }) => {
  const refreshOrders = useRefreshOrders();
  const { mutate: saveTracking, isPending } = usePatchShopsOrdersOrderIdTracking();
  const [trackingNumber, setTrackingNumber] = useState(initial);

  const handleSave = () => {
    saveTracking(
      { orderId, data: { trackingNumber: trackingNumber.trim() } },
      {
        onSuccess: () => {
          toast.success('Трек-номер сохранён');
          refreshOrders();
        },
        onError: (error) => toast.error(apiErrorMessage(error, 'Не удалось сохранить трек-номер')),
      },
    );
  };

  return (
    <div className={scss.section}>
      <div className={scss.sectionLabel}>Трек-номер</div>
      <div className={scss.trackingRow}>
        <input
          className={scss.trackingInput}
          placeholder="Трек-номер"
          value={trackingNumber}
          maxLength={100}
          onChange={(e) => setTrackingNumber(e.target.value)}
        />
        <button
          className={scss.trackingBtn}
          type="button"
          onClick={handleSave}
          disabled={isPending || trackingNumber.trim().length < 3}
        >
          Сохранить
        </button>
      </div>
    </div>
  );
};

interface Props {
  order: ShopOrder | null;
  reduce: boolean;
}

const OrderPanel: FC<Props> = ({ order, reduce }) => {
  const refreshOrders = useRefreshOrders();
  const { mutate: advance, isPending: advancing } = usePatchShopsOrdersOrderIdAdvance();
  const { mutate: cancel, isPending: canceling } = usePatchShopsOrdersOrderIdCancel();
  const [cancelOpen, setCancelOpen] = useState(false);

  const handleAdvance = () => {
    if (!order) return;
    advance(
      { orderId: order.id },
      {
        onSuccess: () => {
          toast.success('Статус обновлён');
          refreshOrders();
        },
        onError: (error) => toast.error(apiErrorMessage(error, 'Ошибка при обновлении статуса')),
      },
    );
  };

  const handleCancel = () => {
    if (!order) return;
    setCancelOpen(false);
    cancel(
      { orderId: order.id },
      {
        onSuccess: () => {
          toast.success('Заказ отменён, остатки возвращены');
          refreshOrders();
        },
        onError: (error) => toast.error(apiErrorMessage(error, 'Не удалось отменить заказ')),
      },
    );
  };

  if (!order) {
    return (
      <div className={scss.empty}>
        <Package size={36} className={scss.emptyIcon} />
        <p>Выберите заказ из списка</p>
      </div>
    );
  }

  const { nextLabel, canCancel, canTrack } = getOrderActions(order.status);
  const isCanceled = order.status === 'CANCELED';

  return (
    <>
      <AnimatePresence mode="wait">
        <motion.div
          key={order.id}
          className={scss.panel}
          initial={reduce ? false : { opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22, ease: smooth }}
        >
          <div className={scss.header}>
            <div>
              <div className={scss.orderId}>Заказ #{order.id}</div>
              <div className={scss.orderDate}>{fmtDate(order.createdAt)}</div>
            </div>
            <span className={`${scss.statusPill} ${scss[order.status]}`}>
              {ORDER_STATUS_LABEL[order.status]}
            </span>
          </div>

          <div className={scss.section}>
            <div className={scss.sectionLabel}>Покупатель</div>
            <div className={scss.sectionValue}>{order.deliveryName}</div>
            <div className={scss.sectionSub}>{order.deliveryPhone}</div>
          </div>

          <div className={scss.section}>
            <div className={scss.sectionLabel}>Адрес доставки</div>
            <div className={scss.sectionValue}>{order.deliveryAddress}</div>
          </div>

          <div className={scss.section}>
            <div className={scss.sectionLabel}>Состав заказа</div>
            <table className={scss.itemsTable}>
              <tbody>
                {order.items.map((item) => (
                  <tr key={item.id} className={scss.itemRow}>
                    <td className={scss.itemTitle}>
                      {item.product.title}
                      {(item.sizeAtBuy || item.colorAtBuy) && (
                        <div className={scss.itemOption}>
                          {[item.sizeAtBuy, item.colorAtBuy].filter(Boolean).join(" · ")}
                        </div>
                      )}
                    </td>
                    <td className={scss.itemQty}>×{item.quantity}</td>
                    <td className={scss.itemPrice}>
                      {fmt(Number(item.finalPriceAtBuy) * item.quantity)}
                    </td>
                  </tr>
                ))}
                <tr className={scss.totalRow}>
                  <td colSpan={2}>Итого</td>
                  <td className={scss.totalAmount}>{fmt(Number(order.finalAmount))}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {canTrack && (
            <TrackingForm key={order.id} orderId={order.id} initial={order.trackingNumber ?? ''} />
          )}

          {nextLabel && (
            <motion.button
              className={scss.actionBtn}
              onClick={handleAdvance}
              disabled={advancing}
              whileHover={reduce ? undefined : { scale: 1.02, transition: { duration: 0.15 } }}
              whileTap={reduce ? undefined : { scale: 0.97 }}
            >
              {order.status === 'SHIPPED' ? <CheckCheck size={15} /> : <SendHorizontal size={15} />}
              {nextLabel}
            </motion.button>
          )}

          {canCancel && (
            <button
              className={scss.cancelBtn}
              type="button"
              onClick={() => setCancelOpen(true)}
              disabled={canceling}
            >
              <Ban size={14} />
              Отменить заказ
            </button>
          )}

          {isCanceled && (
            <div className={scss.canceledNotice}>
              <XCircle size={15} />
              Заказ отменён — действия недоступны
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      <ConfirmModal
        open={cancelOpen}
        title={`Отменить заказ #${order.id}?`}
        message="Покупатель увидит отмену, товары вернутся в остатки. Это действие нельзя отменить."
        confirmLabel="Да, отменить"
        cancelLabel="Не отменять"
        variant="warning"
        onConfirm={handleCancel}
        onCancel={() => setCancelOpen(false)}
      />
    </>
  );
};

export default OrderPanel;
