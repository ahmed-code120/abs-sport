import {
  Clock,
  CheckCircle2,
  XCircle,
  Package,
  Truck,
} from "lucide-react";

import type { OrderStatusHistoryWithProfile } from "@/types/orders";
import { getLocale, getTranslations } from "next-intl/server";

const icons = {
  pending: Clock,
  confirmed: CheckCircle2,
  processing: Package,
  shipped: Truck,
  delivered: CheckCircle2,
  cancelled: XCircle,
};

export default async function OrderStatusHistory({
  history,
}: {
  history: OrderStatusHistoryWithProfile[];
}) {
  const locale = await getLocale();
  const t = await getTranslations("admin.orders");
  const sortedHistory = [...history].reverse();

  return (
    <section className="rounded-2xl border border-white/10 bg-[#141414] p-5">
      <h3 className="font-bold text-white">
        {t("history")}
      </h3>
      <p className="mt-1 text-sm text-gray-500">
        {t("historyDescription")}
      </p>

      {sortedHistory.length === 0 ? (
        <div className="py-10 text-center">
          <Clock className="mx-auto text-gray-600" size={28} />
          <p className="mt-3 text-sm text-gray-400">
            {t("noHistory")}
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          {sortedHistory.map((item, index) => {
            const Icon = icons[item.new_status];

            return (
              <div key={item.id} className="relative flex gap-4">
                {index !== sortedHistory.length - 1 && (
                  <div className="absolute start-[15px] top-9 h-full w-px bg-white/10" />
                )}

                <div className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-[#202020]">
                  <Icon size={15} className="text-orange-400" />
                </div>

                <div className="min-w-0 flex-1 pb-2">
                  <p className="text-sm font-semibold text-white">
                    {t(item.new_status)}
                  </p>

                  <p className="mt-1 text-xs text-gray-500">
                    {item.old_status
                      ? t("statusChanged", { status: t(item.old_status) })
                      : t("initialStatus")}
                  </p>

                  <p className="mt-2 text-xs text-gray-500">
                    {new Date(item.changed_at).toLocaleString(locale)}
                  </p>

                  {item.profile?.full_name && (
                    <p className="mt-1 text-xs text-gray-600">
                      {t("changedBy", { name: item.profile.full_name })}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}