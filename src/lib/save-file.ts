/** Hands a file to the visitor. Nothing is uploaded, the browser makes the file itself. */
export function saveFile(content: Blob | string, name: string, type = "text/plain"): void {
  const address = URL.createObjectURL(typeof content === "string" ? new Blob([content], { type: `${type};charset=utf-8` }) : content);
  const link = document.createElement("a");
  link.href = address;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(address), 4000);
}
