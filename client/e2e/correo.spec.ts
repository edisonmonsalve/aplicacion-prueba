import { expect, test } from "./fixtures";

test("abre el importador desde correo y valida los datos obligatorios", async ({ adminPage }) => {
  await adminPage.goto("/facturas");
  await adminPage.getByRole("button", { name: "Importar correo" }).click();

  const dialog = adminPage.getByRole("dialog");
  await expect(dialog.getByText("Importar desde correo")).toBeVisible();
  await dialog.getByLabel("Remitente").fill("proveedor@correo.test");
  await dialog.getByRole("button", { name: "Importar" }).click();
  await expect(adminPage.getByText("Selecciona un archivo .xml, .zip, .eml o .pdf")).toBeVisible();

  await dialog.getByRole("button", { name: "Cancelar" }).click();
  await expect(dialog).toBeHidden();
});

test("abre la bandeja de correo de salida", async ({ adminPage }) => {
  await adminPage.goto("/correo/bandeja");
  await expect(adminPage.getByRole("heading", { name: "Bandeja de correo" })).toBeVisible();
  await expect(adminPage.getByRole("button", { name: "Actualizar" })).toBeVisible();
});
