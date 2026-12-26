"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  CheckCircle2,
  XCircle,
  Loader2,
  AlertTriangle,
} from "lucide-react";

import type { OrderStatus } from "@/types/orders";
import {
  updateOrderStatus,
  cancelOrder,
} from "@/app/admin/dashboard/orders/actions";

const transitions: Record<OrderStatus, OrderStatus[]> = {
  pending: ["confirmed"],
  confirmed: ["processing"],
  processing: ["shipped"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

export default function OrderStatusManager({
  orderId,
  currentStatus,
}: {
  orderId: string;
  currentStatus: OrderStatus;
}) {
  const router = useRouter();
  const t = useTranslations("admin.orders");
  const [isPending, startTransition] = useTransition();

  const [error, setError] = useState("");
  const [showCancel, setShowCancel] = useState(false);
  const [reason, setReason] = useState("");

  const nextStatuses = transitions[currentStatus];

  function handleStatusChange(nextStatus: OrderStatus) {
    setError("");

    startTransition(async () => {
      try {
        await updateOrderStatus(orderId, nextStatus);
        router.refresh();
      } catch (err) {
        console.error("Admin order status update failed:", err);
        setError(t("statusUpdateFailed"));
      }
    });
  }

  function handleCancel() {
    if (reason.trim().length < 3) {
      setError(t("cancelReasonRequired"));
      return;
    }

    setError("");

    startTransition(async () => {
      try {
        await cancelOrder(orderId, reason.trim());
        setShowCancel(false);
        setReason("");
        router.refresh();
      } catch (err) {
        console.error("Admin order cancellation failed:", err);
        setError(t("cancelFailed"));
      }
    });
  }

  return (
    <section className="rounded-2xl border border-white/10 bg-[#141414] p-5">
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-orange-500/10 p-2.5">
          <CheckCircle2 className="text-orange-400" size={21} />
        </div>
        <div>
          <h3 className="font-bold text-white">
           {t("statusManager")}
          </h3>
          <p className="mt-1 text-xs text-gray-500">
            {t("statusDescription")}
          </p>
        </div>
      </div>

      <div className="mt-5 rounded-xl border border-white/10 bg-white/[0.03] p-4">
        <p className="text-xs text-gray-500">{t("currentStatus")}</p>
        <p className="mt-2 text-lg font-bold text-white">
          {t(currentStatus)}
        </p>
      </div>

      {nextStatuses.length > 0 && (
        <div className="mt-5 space-y-3">
          <p className="text-sm font-semibold text-gray-300">
           {t("nextStep")}
          </p>

          {nextStatuses.map((nextStatus) => (
            <button
              key={nextStatus}
              type="button"
              disabled={isPending}
              onClick={() => handleStatusChange(nextStatus)}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-3 text-sm font-bold text-black transition hover:bg-orange-400 disabled:opacity-50"
            >
              {isPending ? (
                <Loader2 size={17} className="animate-spin" />
              ) : (
                <CheckCircle2 size={17} />
              )}
              {t("setStatus", { status: t(nextStatus) })}
            </button>
          ))}
        </div>
      )}

      {currentStatus !== "delivered" &&
        currentStatus !== "cancelled" && (
          <div className="mt-4">
            {!showCancel ? (
              <button
                type="button"
                disabled={isPending}
                onClick={() => {
                  setError("");
                  setShowCancel(true);
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-500/20 px-4 py-3 text-sm font-semibold text-red-400 transition hover:bg-red-500/10 disabled:opacity-50"
              >
                <XCircle size={17} />
                {t("cancelOrder")}
              </button>
            ) : (
              <div className="space-y-3 rounded-xl border border-red-500/20 bg-red-500/[0.04] p-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-red-400">
                  <AlertTriangle size={17} />
                  {t("cancelReason")}
                </div>

                <textarea
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  maxLength={500}
                  rows={3}
                  placeholder={t("reasonPlaceholder")}
                  className="w-full resize-none rounded-lg border border-white/10 bg-[#111] p-3 text-sm text-white outline-none focus:border-red-500/50"
                />

                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={handleCancel}
                    className="flex-1 rounded-lg bg-red-500 px-3 py-2.5 text-sm font-bold text-white hover:bg-red-400 disabled:opacity-50"
                  >
                    {isPending ? t("cancelling") : t("confirmCancel")}
                  </button>

                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => {
                      setShowCancel(false);
                      setReason("");
                      setError("");
                    }}
                    className="rounded-lg border border-white/10 px-4 py-2.5 text-sm text-gray-300 hover:bg-white/5"
                  >
                    {t("back")}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

      {error && (
        <p role="alert" className="mt-4 rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
          {error}
        </p>
      )}

      {(currentStatus === "delivered" ||
        currentStatus === "cancelled") && (
        <p className="mt-4 text-xs text-gray-500">
          {t("finalStatus")}
        </p>
      )}
    </section>
  );
}