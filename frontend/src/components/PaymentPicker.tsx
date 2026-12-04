import { cn } from "@/lib/cn";
import { formatMoney } from "@/lib/format";
import { Card } from "./Card";
import { FakePixQr } from "./FakePixQr";

export const PAGAMENTOS = ["Pix", "Débito", "Crédito", "Dinheiro"] as const;
export type FormaPagamento = (typeof PAGAMENTOS)[number];

type PaymentPickerProps = {
  value: FormaPagamento | null;
  onChange: (forma: FormaPagamento) => void;
  total: number;
  /** Orientação abaixo do título do Pix (balcão). */
  pixHint?: string;
  /** Substitui o QR simples por outra apresentação do Pix (app do aluno: código e contagem). */
  pixContent?: React.ReactNode;
};

// Escolha da forma de pagamento; no Pix mostra o QR Code de demonstração.
export function PaymentPicker({ value, onChange, total, pixHint, pixContent }: PaymentPickerProps) {
  return (
    <>
      <Card>
        <h2 className="text-lg font-bold">Forma de pagamento</h2>
        <div role="radiogroup" aria-label="Forma de pagamento" className="mt-3 grid grid-cols-2 gap-2">
          {PAGAMENTOS.map((forma) => (
            <button
              key={forma}
              type="button"
              role="radio"
              aria-checked={value === forma}
              onClick={() => onChange(forma)}
              className={cn(
                "h-13 rounded-xl border font-semibold",
                value === forma
                  ? "border-2 border-ifma-azul bg-azul-claro text-ifma-azul"
                  : "border-tinta-suave/60 bg-superficie",
              )}
            >
              {forma}
            </button>
          ))}
        </div>
      </Card>

      {value === "Pix" && pixContent}
      {value === "Pix" && !pixContent && (
        <Card className="flex flex-col items-center gap-2 text-center">
          <h2 className="text-lg font-bold">Pague com Pix agora</h2>
          <p className="rounded-full bg-amarelo-claro px-3 py-1 text-xs font-semibold text-amarelo-texto">
            Simulação: este QR Code não cobra nada
          </p>
          <p className="text-sm text-tinta-suave">{pixHint}</p>
          <FakePixQr seed={Math.round(total * 100)} />
          <p className="text-2xl font-bold">{formatMoney(total)}</p>
        </Card>
      )}
    </>
  );
}
