/** Fila usada por "Tocar Sequência"; cai para a galeria se a faixa não estiver nela. */
export function resolveQueue(
  queue: string[],
  trackIds: string[],
  currentId: string | null
): string[] {
  const existing = new Set(trackIds);
  const valid = queue.filter((id) => existing.has(id));
  return currentId !== null && valid.includes(currentId) ? valid : trackIds;
}

/** Próxima faixa (step 1) ou anterior (step -1). Sem `wrap`, para nas pontas. */
export function stepQueue(
  queue: string[],
  currentId: string,
  step: 1 | -1,
  wrap: boolean
): string | null {
  const index = queue.indexOf(currentId);
  if (index < 0 || queue.length < 2) return null;
  const next = index + step;
  if (!wrap && (next < 0 || next >= queue.length)) return null;
  return queue[(next + queue.length) % queue.length];
}
