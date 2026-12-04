/**
 * Situação do pagamento de um pedido, a partir de `forma_pagamento`:
 * Pix é pago na hora, no balcão; os demais (e os pedidos feitos pelo app) são cobrados na entrega.
 */
export const paymentInfo = (forma: string | null): { paid: boolean; label: string } => {
  if (forma === "Pix") return { paid: true, label: "Pago no Pix" };
  // "NO_BALCAO" é o pedido online: a forma é escolhida só na retirada.
  if (!forma || forma === "NO_BALCAO") return { paid: false, label: "Cobrar na entrega" };
  return { paid: false, label: `Cobrar na entrega: ${forma}` };
};
