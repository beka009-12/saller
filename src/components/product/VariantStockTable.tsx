"use client";
import { FC } from "react";
import { variantKey, type VariantDrafts } from "@/src/lib/product-variants";
import scss from "./VariantStockTable.module.scss";

interface VariantStockTableProps {
  sizes: string[];
  colors: string[];
  value: VariantDrafts;
  onChange: (drafts: VariantDrafts) => void;
}

const VariantStockTable: FC<VariantStockTableProps> = ({ sizes, colors, value, onChange }) => {
  if (sizes.length === 0 || colors.length === 0) {
    return <p className={scss.empty}>Выберите размеры и цвета, чтобы указать остатки</p>;
  }

  const setStock = (size: string, color: string, stockCount: string) => {
    const key = variantKey(size, color);
    onChange({ ...value, [key]: { ...value[key], stockCount } });
  };

  return (
    <div className={scss.wrap}>
      <table className={scss.table}>
        <thead>
          <tr>
            <th scope="col">Размер</th>
            {colors.map((color) => (
              <th key={color} scope="col">{color}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sizes.map((size) => (
            <tr key={size}>
              <th scope="row">{size}</th>
              {colors.map((color) => (
                <td key={color}>
                  <input
                    type="number"
                    min="0"
                    inputMode="numeric"
                    placeholder="0"
                    aria-label={`Остаток: размер ${size}, цвет ${color}`}
                    value={value[variantKey(size, color)]?.stockCount ?? ""}
                    onChange={(e) => setStock(size, color, e.target.value)}
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default VariantStockTable;
