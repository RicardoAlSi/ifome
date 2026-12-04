const SIZE = 29;

// Os três quadrados dos cantos, que dão a "cara" de QR Code.
const FINDERS: Array<[number, number]> = [
  [0, 0],
  [SIZE - 7, 0],
  [0, SIZE - 7],
];

const nearFinder = (x: number, y: number) =>
  FINDERS.some(([fx, fy]) => x >= fx - 1 && x <= fx + 7 && y >= fy - 1 && y <= fy + 7);

/**
 * QR Code de DEMONSTRAÇÃO para simular o Pix: é só um desenho, não codifica nenhum dado
 * e nenhum aplicativo de banco consegue lê-lo. Para um Pix real é preciso um provedor de pagamento.
 */
export function FakePixQr({ seed }: { seed: number }) {
  const modules: Array<[number, number]> = [];
  // Gerador pseudoaleatório simples: o mesmo pedido sempre desenha o mesmo padrão.
  let state = seed + 7919;
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      state = (state * 48271) % 2147483647;
      if (!nearFinder(x, y) && state % 100 < 47) modules.push([x, y]);
    }
  }

  return (
    <svg
      viewBox={`-2 -2 ${SIZE + 4} ${SIZE + 4}`}
      className="size-52 rounded-xl bg-white"
      role="img"
      aria-label="QR Code Pix de demonstração"
      shapeRendering="crispEdges"
    >
      <rect x={-2} y={-2} width={SIZE + 4} height={SIZE + 4} fill="#fff" />
      {modules.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill="#12261a" />
      ))}
      {FINDERS.map(([x, y]) => (
        <g key={`f-${x}-${y}`}>
          <rect x={x} y={y} width={7} height={7} fill="#12261a" />
          <rect x={x + 1} y={y + 1} width={5} height={5} fill="#fff" />
          <rect x={x + 2} y={y + 2} width={3} height={3} fill="#12261a" />
        </g>
      ))}
    </svg>
  );
}
