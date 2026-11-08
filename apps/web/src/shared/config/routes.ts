/** Единый реестр маршрутов приложения. Хардкод путей в компонентах запрещён. */
export const ROUTES = {
  dashboard: "/",
  orders: "/orders",
  inventory: "/inventory",
  printers: "/printers",
  clients: "/clients",
  settings: "/settings",
  calculator: "/calc",
  calculatorShop: "/calc/:slug",
  login: "/login",
} as const;

export function calculatorShopPath(slug: string): string {
  return `/calc/${encodeURIComponent(slug)}`;
}
