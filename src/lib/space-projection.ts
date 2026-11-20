/**
 * Display-only PCA of unit capability vectors. The corpus alone defines the
 * mean and basis; shortlist membership, quality and input order cannot move it.
 * A shared linear scale fits both components and the user into [0.08, 0.92].
 * This lossy projection never supplies the compatibility ranking.
 */
export interface ProjectionInput { id: string; vector: readonly number[] }
export interface ProjectedPoint { id: string; x: number; y: number; coordinates: [number, number]; compatibility: number | null }
export interface SpaceProjection {
  points: ProjectedPoint[];
  user: { x: number; y: number; coordinates: [number, number] } | null;
  components: [number[], number[]];
  mean: number[];
  explainedVariance: [number, number];
  omittedIds: string[];
}

function unit(vector: readonly number[], dimensions: number): number[] | null {
  if (!dimensions || vector.length !== dimensions || !Array.from(vector).every(Number.isFinite)) return null;
  const scale = Math.max(...vector.map(Math.abs));
  if (!scale) return null;
  const scaled = vector.map((value) => value / scale);
  const length = Math.hypot(...scaled);
  return scaled.map((value) => value / length);
}

/** Exact normalized-dot terms, kept separate from display coordinates. */
export function normalizedDotContributions(user: readonly number[], product: readonly number[]): { contributions: number[]; total: number } | null {
  const a = unit(user, user.length), b = unit(product, user.length);
  if (!a || !b) return null;
  const contributions = a.map((value, index) => value * b[index]);
  return { contributions, total: Math.max(-1, Math.min(1, contributions.reduce((sum, value) => sum + value, 0))) };
}

/** Symmetric Jacobi eigensolver: fixed pivot ordering, no random seed. */
function principalComponents(matrix: number[][]): { vector: number[]; value: number }[] {
  const size = matrix.length;
  const a = matrix.map((row) => [...row]);
  const vectors = Array.from({ length: size }, (_, i) => Array.from({ length: size }, (_, j): number => Number(i === j)));
  for (let sweep = 0; sweep < 100 * size * size; sweep++) {
    let p = 0, q = 0, largest = 0;
    for (let i = 0; i < size; i++) for (let j = i + 1; j < size; j++) {
      if (Math.abs(a[i][j]) > largest) { largest = Math.abs(a[i][j]); p = i; q = j; }
    }
    if (largest < 1e-12) break;
    const angle = 0.5 * Math.atan2(2 * a[p][q], a[q][q] - a[p][p]);
    const c = Math.cos(angle), s = Math.sin(angle);
    const pp = a[p][p], qq = a[q][q], pq = a[p][q];
    for (let i = 0; i < size; i++) if (i !== p && i !== q) {
      const ip = a[i][p], iq = a[i][q];
      a[i][p] = a[p][i] = c * ip - s * iq;
      a[i][q] = a[q][i] = s * ip + c * iq;
    }
    a[p][p] = c * c * pp - 2 * c * s * pq + s * s * qq;
    a[q][q] = s * s * pp + 2 * c * s * pq + c * c * qq;
    a[p][q] = a[q][p] = 0;
    for (let i = 0; i < size; i++) {
      const ip = vectors[i][p], iq = vectors[i][q];
      vectors[i][p] = c * ip - s * iq;
      vectors[i][q] = s * ip + c * iq;
    }
  }
  return Array.from({ length: size }, (_, index) => {
    const vector = vectors.map((row) => row[index]);
    const pivot = vector.reduce((best, value, i) => Math.abs(value) > Math.abs(vector[best]) ? i : best, 0);
    if (vector[pivot] < 0) for (let i = 0; i < size; i++) vector[i] *= -1;
    return { vector, value: Math.max(0, a[index][index]), index };
  }).sort((a, b) => b.value - a.value || a.index - b.index);
}

export function projectSpace(products: readonly ProjectionInput[], userVector: readonly number[]): SpaceProjection {
  const ordered = [...products].sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  const dimensions = userVector.length || ordered.find((item) => item.vector.length)?.vector.length || 0;
  const omittedIds: string[] = [];
  const valid = ordered.flatMap((item) => {
    const vector = unit(item.vector, dimensions);
    if (!vector) { omittedIds.push(item.id); return []; }
    return [{ id: item.id, vector }];
  });
  const userUnit = unit(userVector, dimensions);
  const mean = Array.from({ length: dimensions }, (_, i) => valid.reduce((sum, item) => sum + item.vector[i], 0) / (valid.length || 1));
  const centered = valid.map((item) => item.vector.map((value, i) => value - mean[i]));
  const covariance = mean.map((_, i) => mean.map((__, j) => centered.reduce((sum, vector) => sum + vector[i] * vector[j], 0) / (valid.length || 1)));
  const eigen = principalComponents(covariance);
  const zero = () => Array<number>(dimensions).fill(0);
  const components: [number[], number[]] = [eigen[0]?.vector ?? zero(), eigen[1]?.vector ?? zero()];
  const totalVariance = eigen.reduce((sum, item) => sum + item.value, 0);
  const explainedVariance: [number, number] = totalVariance > 1e-12
    ? [(eigen[0]?.value ?? 0) / totalVariance, (eigen[1]?.value ?? 0) / totalVariance] : [0, 0];
  const coordinates = (vector: number[]): [number, number] => components.map((axis) => axis.reduce((sum, value, i) => sum + value * (vector[i] - mean[i]), 0)) as [number, number];
  const raw = valid.map((item) => ({ ...item, coordinates: coordinates(item.vector) }));
  const userCoordinates = userUnit ? coordinates(userUnit) : null;
  const extent = Math.max(1e-9, ...raw.flatMap((item) => item.coordinates.map(Math.abs)), ...(userCoordinates?.map(Math.abs) ?? []));
  const screen = (point: [number, number]) => ({ x: 0.5 + 0.42 * point[0] / extent, y: 0.5 - 0.42 * point[1] / extent, coordinates: point });
  return {
    points: raw.map((item) => ({ id: item.id, ...screen(item.coordinates), compatibility: userUnit
      ? Math.max(-1, Math.min(1, item.vector.reduce((sum, value, i) => sum + value * userUnit[i], 0))) : null })),
    user: userCoordinates ? screen(userCoordinates) : null,
    mean, components, explainedVariance, omittedIds,
  };
}
