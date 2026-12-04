import { describe, expect, it } from "vitest";
import { paymentInfo } from "@/lib/payment";

describe("situação do pagamento", () => {
  it("Pix já está pago", () => {
    expect(paymentInfo("Pix")).toEqual({ paid: true, label: "Pago no Pix" });
  });
  it("débito, crédito e dinheiro são cobrados na entrega", () => {
    for (const forma of ["Débito", "Crédito", "Dinheiro"]) {
      expect(paymentInfo(forma)).toEqual({ paid: false, label: `Cobrar na entrega: ${forma}` });
    }
  });
  it("pedido feito pelo app é cobrado na entrega", () => {
    expect(paymentInfo("NO_BALCAO")).toEqual({ paid: false, label: "Cobrar na entrega" });
    expect(paymentInfo(null).paid).toBe(false);
  });
});
