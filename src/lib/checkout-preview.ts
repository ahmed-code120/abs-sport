export function calculateCheckoutPreview(
  subtotal: number,
  deliveryFee: number,
  freeDeliveryThreshold: number | null,
) {
  const toMills = (amount: number) => {
    if (!Number.isFinite(amount) || amount < 0) {
      throw new RangeError("Checkout amounts must be finite and non-negative.");
    }

    return Math.round((amount + Number.EPSILON) * 1000);
  };

  const subtotalMills = toMills(subtotal);
  const deliveryMills = toMills(deliveryFee);
  const thresholdMills =
    freeDeliveryThreshold === null ? null : toMills(freeDeliveryThreshold);
  const shippingMills =
    thresholdMills !== null && subtotalMills >= thresholdMills
      ? 0
      : deliveryMills;

  return {
    subtotal: subtotalMills / 1000,
    delivery: shippingMills / 1000,
    total: (subtotalMills + shippingMills) / 1000,
  };
}
