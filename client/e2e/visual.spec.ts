import { expect, test } from "./fixtures";

/**
 * MEJ-012: regresión visual de pantallas con datos controlados.
 *
 * Las capturas se comparan con las imágenes de `e2e/visual-snapshots/`. La
 * configuración desactiva animaciones y el cursor, y enmascara el reloj del
 * header, que es lo único que cambia sin que haya una regresión.
 */
test("regresión visual: inicio de sesión", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: "Bienvenido" })).toBeVisible();
  await expect(page).toHaveScreenshot("login.png");
});

test("regresión visual: importar desde correo", async ({ adminPage }) => {
  await adminPage.goto("/facturas");
  await adminPage.getByRole("button", { name: "Importar correo" }).click();

  const dialog = adminPage.getByRole("dialog");
  await expect(dialog.getByText("Importar desde correo")).toBeVisible();
  await expect(dialog).toHaveScreenshot("importar-correo.png");
});

test("regresión visual: bandeja de correo vacía", async ({ adminPage }) => {
  await adminPage.goto("/correo/bandeja");
  await expect(adminPage.getByRole("heading", { name: "Bandeja de correo" })).toBeVisible();
  await expect(adminPage).toHaveScreenshot("bandeja-correo.png", {
    mask: [adminPage.locator(".ui-status__text")], // reloj en vivo del header
  });
});
