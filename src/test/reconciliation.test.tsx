import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import Index from "@/pages/Index";

afterEach(cleanup);

it("shows the reconciled values on all nine tabs", { timeout: 20_000 }, () => {
  render(<Index />);

  expect(screen.getAllByText("69,59 млн").length).toBeGreaterThan(0);
  expect(screen.getAllByText("−2,01 млн").length).toBeGreaterThan(0);

  fireEvent.click(screen.getByRole("button", { name: "Молоко" }));
  expect(screen.getByText("65 114 493,57")).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Мясо" }));
  expect(screen.getByText("229 325 709,56")).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Прочее" }));
  expect(screen.getByText("33 506 794,33 ₽")).toBeInTheDocument();
  expect(screen.getByText("12 000 000,00 ₽")).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Расчёт инвест" }));
  expect(screen.getByDisplayValue("150 000 000,00")).toBeInTheDocument();
  expect(screen.getByText("−79 016 393,44 ₽")).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Безубыточность" }));
  expect(screen.getAllByText("35,96 ₽/кг").length).toBeGreaterThan(0);
  expect(screen.getAllByText("37,93 ₽/кг").length).toBeGreaterThan(0);

  fireEvent.click(screen.getByRole("button", { name: "Помесячно" }));
  const december = screen.getByRole("row", { name: /^Дек / });
  expect(within(december).getAllByRole("cell")[1]).toHaveTextContent("40,20");
  expect(screen.getAllByText("69,59 млн").length).toBeGreaterThan(0);

  fireEvent.click(screen.getByRole("button", { name: "Сравнение" }));
  expect(screen.getAllByText("214 164 784,91").length).toBeGreaterThan(0);
  expect(screen.getAllByText("69 585 446,18").length).toBeGreaterThan(0);

  fireEvent.click(screen.getByRole("button", { name: "Логика" }));
  expect(screen.getByText(/Результат производства = результат молока.*субсидии.*общехозяйственные расходы/)).toBeInTheDocument();
});
