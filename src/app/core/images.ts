/**
 * Fotografías de la web (Unsplash, licencia libre). Para usar fotos propias, súbelas a public/images y
 * cambia aquí la URL, por ejemplo '/images/hero.webp'.
 */
const unsplash = (id: string, width: number) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${width}&q=78`;

export const IMAGES = {
  /** Velero navegando en mar abierto. */
  hero: unsplash('1540946485063-a40da27545f8', 1800),
  /** Proa de una embarcación sobre agua turquesa, vista cenital. */
  tech: unsplash('1523496922380-91d5afba98a3', 1200),
  /** Embarcaciones fondeadas en una bahía. */
  experiences: unsplash('1534008897995-27a23e859048', 1600),
  /** Yate a motor navegando. */
  transfers: unsplash('1605281317010-fe5ffe798166', 1600),
  /** Gran velero con todo el trapo. */
  manifesto: unsplash('1563296291-14f26f10c20f', 1600),
  /** Yate amarrado en puerto. */
  services: unsplash('1562281302-809108fd533c', 1400),
  /** Mar en calma. */
  sea: unsplash('1518837695005-2083093ee35b', 1600),
  /** Orilla con olas suaves. */
  shore: unsplash('1476673160081-cf065607f449', 1400),
  /** Costa turquesa vista desde el aire. */
  coast: unsplash('1504681869696-d977211a5f4c', 1400),
};
