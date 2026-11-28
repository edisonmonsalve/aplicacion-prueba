/**
 * Descarga un XML como archivo. No se añade BOM: delante de la declaración
 * `<?xml ...?>` lo convertiría en un documento inválido.
 */
export function downloadXml(filename: string, contenido: string) {
  const blob = new Blob([contenido], { type: "application/xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = filename;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  URL.revokeObjectURL(url);
}
