import { expect, test, unique } from "./fixtures";

/**
 * El centro se alimenta de las notificaciones persistidas por el servidor.
 * Se prepara un producto con stock bajo para tener una alerta determinista,
 * sin depender de los datos de demostración ni del orden de las pruebas.
 */
test("abre la campana, consulta el panel y marca una notificación como leída", async ({
  adminPage,
  adminApi,
}) => {
  const sufijo = unique("noti").replace(/[^a-z0-9]/gi, "").slice(-8).toUpperCase();
  const sku = `NOTI-${sufijo}`;

  const categoria = await adminApi.post("/api/categories", {
    data: { nombre: `Categoría ${sufijo}` },
  });
  expect(categoria.ok(), "No se pudo preparar la categoría").toBeTruthy();
  const categoriaCreada = (await categoria.json()) as { id: number };

  const producto = await adminApi.post("/api/products", {
    data: {
      sku,
      nombre: `Producto ${sufijo}`,
      category_id: categoriaCreada.id,
      precio: 100,
      stock_minimo: 5,
    },
  });
  expect(producto.ok(), "No se pudo preparar el producto con stock bajo").toBeTruthy();

  await adminPage.goto("/");
  const campana = adminPage.getByRole("button", { name: /Notificaciones/ });
  await expect(campana).toBeVisible();
  await campana.click();

  await expect(adminPage.getByRole("tab", { name: "Todas" })).toBeVisible();
  await adminPage.getByRole("tab", { name: "Stock" }).click();
  await expect(adminPage.getByRole("checkbox", { name: "Recibir notificaciones de Stock" })).toBeChecked();

  const alerta = adminPage
    .getByRole("tabpanel", { name: "Stock" })
    .getByRole("listitem")
    .filter({ hasText: `Stock bajo: ${sku}` })
    .first();
  await expect(alerta).toBeVisible();
  await alerta.getByRole("button", { name: "Marcar como leída" }).click();
  await expect(alerta).toContainText("Leída");
});

test("en móvil la campana abre el panel en un drawer", async ({ adminPage }) => {
  await adminPage.setViewportSize({ width: 390, height: 844 });
  await adminPage.goto("/");

  await adminPage.getByRole("button", { name: /Notificaciones/ }).click();
  const drawer = adminPage.getByRole("dialog", { name: "Notificaciones" });
  await expect(drawer).toBeVisible();
  await expect(drawer.getByRole("tab", { name: "Todas" })).toBeVisible();
});
