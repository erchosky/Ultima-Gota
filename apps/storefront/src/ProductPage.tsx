import { useState } from "react";

export interface Product {
  id: number;
  name: string;
  priceCents: number;
  publicCampaignRef?: string;
}
const colors = [
  "#e9a12b",
  "#8b9e49",
  "#bd624e",
  "#edbd42",
  "#c0b445",
  "#de8d58",
];
function Bottle({ color }: { color: string }) {
  return (
    <svg
      className="bottle"
      viewBox="0 0 200 330"
      role="img"
      aria-label="Botella de zumo de demostración"
    >
      <ellipse cx="100" cy="304" rx="63" ry="12" fill="#e1d9c8" />
      <rect x="78" y="20" width="44" height="25" rx="7" fill="#303e2b" />
      <path
        d="M79 44h42v35c0 12 34 25 34 51v142c0 16-12 25-28 25H73c-16 0-28-9-28-25V130c0-26 34-39 34-51Z"
        fill={color}
      />
      <path
        d="M65 139v118"
        stroke="#fff"
        strokeOpacity=".27"
        strokeWidth="8"
        strokeLinecap="round"
      />
      <rect x="43" y="153" width="114" height="91" rx="2" fill="#faf5df" />
      <text
        x="100"
        y="181"
        textAnchor="middle"
        fontSize="13"
        fontFamily="Georgia,serif"
        fill="#263d2d"
      >
        última gota
      </text>
      <circle cx="100" cy="207" r="12" fill={color} />
      <text
        x="100"
        y="234"
        textAnchor="middle"
        fontSize="7"
        letterSpacing="2"
        fill="#58624c"
      >
        HECHO EN EL BARRIO
      </text>
    </svg>
  );
}

export function ProductPage({
  product,
  context,
  catalog,
}: {
  product: Product;
  context: any;
  catalog: { id: number; name: string }[];
}) {
  const [qty, setQty] = useState(1);
  const price =
    product.id === 2 && context?.edition !== "corrected"
      ? 240
      : product.priceCents;
  const money = (cents: number) =>
    new Intl.NumberFormat("es-ES", {
      style: "currency",
      currency: "EUR",
    }).format(cents / 100);
  return (
    <>
      <p className="breadcrumbs">
        EL CATÁLOGO <span aria-hidden="true">/</span> FICHA DE PRODUCTO
      </p>
      <section className="product-hero" data-product={product.id}>
        <div className="product-art">
          <span className="product-mark">
            DE LA FRUTA
            <br />A TU MESA.
          </span>
          <Bottle color={colors[product.id - 1] ?? colors[0]} />
          <span className="art-note">250 ml · muestra de laboratorio</span>
        </div>
        <div className="product-copy">
          <p className="eyebrow">
            REFERENCIA {String(product.id).padStart(3, "0")} · ZUMO DE TEMPORADA
          </p>
          <h1>{product.name}</h1>
          <p className="product-description">
            Fruta de cerca, un poco de tiempo y nada de prisa. Una botella para
            acompañar las cosas buenas de cada día.
          </p>
          <p className="price" data-price>
            {money(price)}
          </p>
          <span className="product-unit">
            Botella de 250 ml · precio por unidad
          </span>
          <div className="product-facts">
            <span>Preparado en el barrio</span>
            <span>Sin pagos reales</span>
            <span>Datos de demostración</span>
          </div>
          {context?.chapter >= 2 && (
            <div className="tasting-tray" aria-label="Calculadora rápida de botellas">
              <span>Simular lote:</span>
              <button type="button" className="secondary" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Menos botellas">−</button>
              <strong>{qty} {qty === 1 ? "botella" : "botellas"}</strong>
              <button type="button" className="secondary" onClick={() => setQty((q) => Math.min(12, q + 1))} aria-label="Más botellas">+</button>
              <span data-tray-total>{money(price * qty)}</span>
            </div>
          )}
          {product.publicCampaignRef && (
            <p
              className="old-campaign"
              data-campaign-ref={product.publicCampaignRef}
            >
              Archivo de temporada:{" "}
              {context?.chapter >= 6 ? (
                <a href={product.publicCampaignRef}>Verano sin colas</a>
              ) : (
                <span>Verano sin colas</span>
              )}
              <small>
                {context?.chapter >= 6
                  ? "Referencia pública de la campaña antigua."
                  : "La revisión de esta campaña se abrirá en el siguiente acto."}
              </small>
            </p>
          )}
          <p className="product-reference">
            Referencia pública: <strong>{product.id}</strong>. El identificador
            selecciona una ficha del catálogo.
          </p>
          {context?.chapter === 1 && (
            <p className="store-case-note" data-ch1-status>
              {product.id === 1
                ? "Sam abrió este enlace pensando que enseñaría Pera del huerto, pero muestra Naranja de barrio."
                : product.id === 2
                  ? "Ficha correcta encontrada: Pera del huerto. Ya puedes volver a la pestaña de Última Gota."
                  : `Esto es ${product.name} (ref. ${product.id}). Sam sigue buscando Pera del huerto.`}
            </p>
          )}
        </div>
      </section>
      <section className="catalog-section" hidden={context?.chapter === 1}>
        <div className="catalog-heading">
          <h2>Más del barrio</h2>
          <span>Seis referencias. Una pequeña tienda.</span>
        </div>
        <div className="product-grid">
          {catalog.map(({ id: productId, name }, i) => (
            <a
              className={
                "product-card " + (productId === product.id ? "active" : "")
              }
              key={productId}
              href={`/producto?id=${productId}`}
            >
              <span className={`mini-fruit fruit-${i}`} aria-hidden="true">
                ●
              </span>
              <small>REF. {String(productId).padStart(3, "0")}</small>
              <strong>{name}</strong>
              <span aria-hidden="true">↗</span>
            </a>
          ))}
        </div>
      </section>
    </>
  );
}
