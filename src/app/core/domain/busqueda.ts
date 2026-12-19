/** Quita tildes y mayúsculas: "Batería" y "bateria" son lo mismo. */
export function normalizar(texto: string): string {
  return (texto ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

/** Búsqueda mientras se escribe: todas las palabras deben aparecer, en cualquier orden. */
export function filtrarProductos<T extends { nombre: string; categoria?: string }>(lista: T[], consulta: string): T[] {
  const palabras = normalizar(consulta).split(/\s+/).filter(Boolean);
  if (!palabras.length) return lista;
  return lista.filter((p) => {
    const texto = normalizar(`${p.nombre} ${p.categoria ?? ''}`);
    return palabras.every((w) => texto.includes(w));
  });
}
