import { expect, test, unique } from "./fixtures";

test("importa un XML de compra y revisa su validación", async ({ adminPage, adminApi }) => {
  const suffix = unique("xml").replace(/[^a-z0-9]/gi, "").slice(-8);
  const sku = `XML-${suffix.toUpperCase()}`;

  const categoria = await adminApi.post("/api/categories", {
    data: { nombre: `Categoría ${suffix}`, codigo: `X${suffix.slice(-5)}` },
  });
  expect(categoria.ok(), "No se pudo preparar la categoría").toBeTruthy();

  const nombre = `Servicio ${suffix}`;
  const producto = await adminApi.post("/api/products", {
    data: {
      sku,
      nombre,
      category_id: (await categoria.json()).id,
      precio: 1000,
      costo: 400,
      stock_minimo: 0,
    },
  });
  expect(producto.ok(), "No se pudo preparar el producto").toBeTruthy();

  // Formato real Invoice/LineItems: sin SKU, con IVA y total pagadero.
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<Invoice>
  <InvoiceNumber>FAC-${suffix}</InvoiceNumber>
  <IssueDate>2026-11-28</IssueDate>
  <Supplier>
    <Name>Comercializadora Ejemplo S.A.S.</Name>
    <TaxId>900123456-7</TaxId>
  </Supplier>
  <LineItems>
    <Item>
      <Description>${nombre}</Description>
      <Quantity>1</Quantity>
      <UnitPrice>100.00</UnitPrice>
      <TaxRate>0.19</TaxRate>
      <LineTotal>119.00</LineTotal>
    </Item>
  </LineItems>
  <Totals>
    <Subtotal>100.00</Subtotal>
    <TaxTotal>19.00</TaxTotal>
    <PayableAmount>119.00</PayableAmount>
  </Totals>
</Invoice>`;

  await adminPage.goto("/facturas");
  await adminPage.getByRole("button", { name: "Importar XML" }).click();

  const dialog = adminPage.getByRole("dialog");
  await dialog.getByLabel("Contenido XML").fill(xml);
  await dialog.getByRole("button", { name: "Importar" }).click();

  await expect(dialog.getByText("Lista para revisar y confirmar")).toBeVisible();
  await dialog.getByRole("button", { name: "Ver factura" }).click();

  await expect(adminPage.getByRole("heading", { name: /Factura COM-/ })).toBeVisible();
  await expect(adminPage.getByText("Validación de compra")).toBeVisible();
  await expect(adminPage.getByText("Sin bloqueos: puedes confirmar la factura")).toBeVisible();
});

test("exporta una factura en XML DIAN desde el detalle", async ({ adminPage, adminApi }) => {
  const suffix = unique("exp").replace(/[^a-z0-9]/gi, "").slice(-8);
  const categoria = await adminApi.post("/api/categories", {
    data: { nombre: `Categoría ${suffix}`, codigo: `E${suffix.slice(-5)}` },
  });
  expect(categoria.ok(), "No se pudo preparar la categoría").toBeTruthy();
  const producto = await adminApi.post("/api/products", {
    data: {
      sku: `EXP-${suffix.toUpperCase()}`,
      nombre: `Producto ${suffix}`,
      category_id: (await categoria.json()).id,
      precio: 1000,
      costo: 400,
      stock_minimo: 0,
    },
  });
  expect(producto.ok(), "No se pudo preparar el producto").toBeTruthy();
  const factura = await adminApi.post("/api/invoices", {
    data: {
      tipo: "venta",
      fecha: "2026-11-28",
      contraparte: `Cliente ${suffix}`,
      documento: "1020304050",
      items: [{ product_id: (await producto.json()).id, cantidad: 2, precio_unitario: 100 }],
    },
  });
  expect(factura.ok(), "No se pudo preparar la factura").toBeTruthy();
  const id = (await factura.json()).id;

  const respuesta = await adminApi.get(`/api/invoices/${id}/xml-dian`);
  expect(respuesta.ok()).toBeTruthy();
  expect(respuesta.headers()["content-type"]).toContain("xml");
  expect(await respuesta.text()).toContain("<cbc:UBLVersionID>UBL 2.1</cbc:UBLVersionID>");

  await adminPage.goto(`/facturas/${id}`);
  const [descarga] = await Promise.all([
    adminPage.waitForEvent("download"),
    adminPage.getByRole("button", { name: "Exportar XML DIAN" }).click(),
  ]);
  expect(descarga.suggestedFilename()).toMatch(/\.xml$/);
});

test("importa el ejemplo UBL 2.1 de la DIAN desde la pantalla", async ({ adminPage, adminApi }) => {
  const suffix = unique("ubl").replace(/[^a-z0-9]/gi, "").slice(-8);
  const categoria = await adminApi.post("/api/categories", {
    data: { nombre: `Categoría ${suffix}`, codigo: `U${suffix.slice(-5)}` },
  });
  expect(categoria.ok(), "No se pudo preparar la categoría").toBeTruthy();

  // El ejemplo UBL trae esta descripción exacta y IVA del 19 % en TaxTotal.
  const producto = await adminApi.post("/api/products", {
    data: {
      sku: `UBL-${suffix.toUpperCase()}`,
      nombre: "Servicio de consultoría tecnológica",
      category_id: (await categoria.json()).id,
      precio: 100000,
      costo: 50000,
      stock_minimo: 0,
    },
  });
  expect(producto.ok(), "No se pudo preparar el producto").toBeTruthy();

  await adminPage.goto("/facturas");
  await adminPage.getByRole("button", { name: "Importar XML" }).click();

  const dialog = adminPage.getByRole("dialog");
  await dialog.getByRole("combobox", { name: "Cargar ejemplo" }).click();
  await adminPage.getByRole("option", { name: "UBL 2.1 (DIAN)" }).click();
  await dialog.getByRole("button", { name: "Importar" }).click();

  await expect(dialog.getByText("Lista para revisar y confirmar")).toBeVisible();
  await dialog.getByRole("button", { name: "Ver factura" }).click();

  await expect(adminPage.getByText("Validación de compra")).toBeVisible();
  await expect(adminPage.getByText("Sin bloqueos: puedes confirmar la factura")).toBeVisible();

  // El XML importado queda como adjunto descargable desde la validación.
  const [descarga] = await Promise.all([
    adminPage.waitForEvent("download"),
    adminPage
      .getByRole("button", { name: "Descargar adjunto factura-importada.xml" })
      .click(),
  ]);
  expect(descarga.suggestedFilename()).toBe("factura-importada.xml");
});
