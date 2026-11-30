import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Alert } from "@/components/Alert";
import { Button } from "@/components/Button";
import { OrderCode } from "@/components/OrderCode";
import { QuantityStepper } from "@/components/QuantityStepper";
import { AvailabilityBadge, StatusBadge } from "@/components/StatusBadge";

afterEach(cleanup);

describe("StatusBadge", () => {
  it("mostra o nome de cada status do pedido", () => {
    render(
      <>
        <StatusBadge status="RECEBIDO" />
        <StatusBadge status="EM_PREPARO" />
        <StatusBadge status="PRONTO" />
        <StatusBadge status="CANCELADO" />
      </>,
    );
    for (const label of ["Recebido", "Em preparo", "Pronto para retirada", "Cancelado"]) {
      expect(screen.getByText(label)).toBeTruthy();
    }
  });
});

describe("AvailabilityBadge", () => {
  it("Disponível, Últimas N e Esgotado", () => {
    render(
      <>
        <AvailabilityBadge disponibilidade="DISPONIVEL" estoque={30} />
        <AvailabilityBadge disponibilidade="ULTIMAS_UNIDADES" estoque={4} />
        <AvailabilityBadge disponibilidade="ESGOTADO" estoque={0} />
      </>,
    );
    expect(screen.getByText("Disponível")).toBeTruthy();
    expect(screen.getByText("Últimas 4")).toBeTruthy();
    expect(screen.getByText("Esgotado")).toBeTruthy();
  });
});

describe("QuantityStepper", () => {
  it("chama onChange com +1 e -1", () => {
    const onChange = vi.fn();
    render(<QuantityStepper value={2} onChange={onChange} min={1} max={5} label="Pão de queijo" />);
    fireEvent.click(screen.getByLabelText("Aumentar Pão de queijo"));
    fireEvent.click(screen.getByLabelText("Diminuir Pão de queijo"));
    expect(onChange).toHaveBeenNthCalledWith(1, 3);
    expect(onChange).toHaveBeenNthCalledWith(2, 1);
  });
  it("trava no mínimo e no máximo", () => {
    render(<QuantityStepper value={1} onChange={() => {}} min={1} max={1} label="Coxinha" />);
    expect((screen.getByLabelText("Diminuir Coxinha") as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByLabelText("Aumentar Coxinha") as HTMLButtonElement).disabled).toBe(true);
  });
});

describe("Button", () => {
  it("em carregamento fica desabilitado e não dispara cliques", () => {
    const onClick = vi.fn();
    render(
      <Button loading onClick={onClick}>
        Enviando pedido…
      </Button>,
    );
    const button = screen.getByRole("button", { name: /Enviando pedido/ }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    expect(button.getAttribute("aria-busy")).toBe("true");
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });
  it("desabilitado não dispara cliques", () => {
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Adicionar
      </Button>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Adicionar" }));
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe("Alert e OrderCode", () => {
  it("erro usa role=alert para leitores de tela", () => {
    render(<Alert tone="error" title="Esse horário lotou" />);
    expect(screen.getByRole("alert").textContent).toContain("Esse horário lotou");
  });
  it("mostra o código do pedido", () => {
    render(<OrderCode code="A-042" />);
    expect(screen.getByText("A-042")).toBeTruthy();
  });
});
