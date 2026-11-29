import { installNetworkObserver } from "./network-log";
installNetworkObserver();

import {readResponse} from "./read-response";
import { useEffect, useState } from "react";
import { ProductPage, type Product } from "./ProductPage";
import { AccountPage } from "./AccountPage";
import { CampaignPage } from "./CampaignPage";
import { RequestDesk } from "./RequestDesk";
import {
  PracticeOrdersPage,
  DescriptionsPage,
  MessagePage,
  ReviewsPage,
} from "./PracticePages";
import { OrdersPage } from "./OrdersPage";
import { StoreCoach } from "./StoreCoach";
import { StoreInspector } from "./StoreInspector";
export function Store() {
  const [context, setContext] = useState<any>(null),
    [product, setProduct] = useState<Product | null>(null),
    [catalog, setCatalog] = useState<{ id: number; name: string }[]>([]),
    [error, setError] = useState("");
  const path = location.pathname,
    isProduct = path === "/" || path === "/producto",
    rawId = new URLSearchParams(location.search).get("id") ?? "1",
    id = Number(rawId);
  useEffect(() => {
    let live = true;
    fetch("/api/context")
      .then((r) => readResponse(r))
      .then((c) => {
        if (live) setContext(c);
      })
      .catch(() => {
        if (live)
          setError(
            "La tienda no responde. Abre el diagnóstico del escritorio.",
          );
      });
    if (isProduct)
      Promise.all([
        fetch(`/api/products?id=${encodeURIComponent(rawId)}`).then(async (r) => {
          const p = await readResponse(r);
          if (!r.ok) throw new Error(p.error);
          return p;
        }),
        fetch("/api/catalog").then((r) => readResponse(r)),
      ])
        .then(([p, c]) => {
          if (live) {
            setProduct(p);
            setCatalog(c);
          }
        })
        .catch((e) => {
          if (live) setError(e.message);
        });
    return () => {
      live = false;
    };
  }, [rawId, isProduct]);
  useEffect(() => {
    document.title = `${product?.name ?? "Tienda de práctica"} · Última Gota`;
  }, [product?.name]);
  const price =
    product?.id === 2 && context?.edition !== "corrected"
      ? 240
      : product?.priceCents;
  useEffect(() => {
    window.render_game_to_text = () =>
      JSON.stringify({
        mode: "store",
        page: path,
        demo: document.querySelector("[data-frame-report]")?.textContent,
        product: product?.id,
        name: product?.name,
        visiblePriceCents: price,
        edition: context?.edition,
        chapter: context?.chapter,
      });
    window.advanceTime = async () => {};
  }, [product, price, context, path]);
  const featureAllowed =
    path === "/campanas/verano-sin-colas"
      ? context?.chapter === 6
      : path === "/mi-cuenta"
        ? context?.chapter >= 7
        : path === "/mis-pedidos" || path === "/pedido"
          ? context?.chapter >= 10
          : path === "/mesa"
            ? context?.chapter >= 11 && ![18, 19].includes(context?.chapter)
            : path === "/practica/pedidos"
              ? context?.chapter === 16
              : path === "/practica/descripciones"
                ? context?.chapter === 17
                : path === "/campanas/mensaje"
                  ? [18, 19].includes(context?.chapter)
                  : path === "/resenas"
                    ? context?.chapter === 20
                    : true;
  return (
    <div className="store-shell">
      <a className="skip-link" href="#product">
        Saltar al contenido
      </a>
      <header className="store-header">
        <a className="brand" href="/producto?id=1">
          <span className="drop" aria-hidden="true">
            ●
          </span>
          <span>
            última gota<small>ZUMOS DEL BARRIO</small>
          </span>
        </a>
        {context?.chapter >= 7 ? (
          <nav className="store-nav" aria-label="Secciones de tienda">
            <a href="/producto?id=2">Catálogo</a>
            <a href="/mi-cuenta">Mi cuenta</a>
            {context.chapter >= 10 && <a href="/mis-pedidos">Mis pedidos</a>}
            {context.chapter >= 11 && ![18, 19].includes(context.chapter) && (
              <a href="/mesa">Mesa de peticiones</a>
            )}
            {context.chapter === 16 && (
              <a href="/practica/pedidos">Pedido de práctica</a>
            )}
            {context.chapter === 17 && (
              <a href="/practica/descripciones">Descripciones</a>
            )}
            {[18, 19].includes(context.chapter) && (
              <a href="/campanas/mensaje?mensaje=MARCA-INICIAL">
                Mensaje de campaña
              </a>
            )}
            {context.chapter === 20 && <a href="/resenas">Reseñas</a>}
          </nav>
        ) : (
          <span className="store-motto">
            Cosas pequeñas.
            <br />
            <strong>Bien exprimidas.</strong>
          </span>
        )}
      </header>
      <div
        className="lab-strip"
        role="region"
        aria-label="Estado de la copia de laboratorio"
      >
        <span>EN INVESTIGACIÓN · COPIA DE ÚLTIMA GOTA</span>
        <span>
          {context?.edition !== "corrected" &&
          ((context?.chapter >= 7 && context.chapter <= 9) ||
            (context?.chapter >= 12 && context?.chapter <= 17))
            ? "Copia de práctica anterior a la revocación"
            : (context?.label ?? "Cargando copia…")}
          {context?.chapter
            ? ` · expediente ${String(context.chapter).padStart(2, "0")}`
            : ""}
        </span>
        {context?.chapter === 15 && (
          <strong>
            {context.controls === "corrected"
              ? "Controles corregidos propuestos"
              : "Controles de práctica"}
          </strong>
        )}
        <span data-edition={context?.edition}>
          {context?.edition === "corrected"
            ? "Precio corregido"
            : "Versión de revisión"}
        </span>
      </div>
      <StoreInspector
        chapter={context?.chapter}
        product={product}
        visiblePriceCents={price}
      />
      {context && (
        <StoreCoach
          key={context.copyId ?? "none"}
          context={context}
          currentId={rawId}
          productName={product?.name}
          hasError={Boolean(error)}
        />
      )}
      <main id="product" aria-label="Contenido de la tienda">
        {error ? (
          <section className="panel">
            <h1>No podemos abrir esa ficha</h1>
            <p role="alert">{error}</p>
            <a
              href={context?.classroomOrigin ?? "http://localhost:4310"}
              target={context?.classroomTarget}
            >
              Volver al escritorio para abrir la copia
            </a>
          </section>
        ) : !context ? (
          <p role="status">Preparando la copia…</p>
        ) : !featureAllowed ? (
          <section className="panel">
            <h1>Abre el expediente correspondiente</h1>
            <p>
              Esta función necesita una copia autorizada del caso. Vuelve al
              escritorio y prepara su escenario.
            </p>
          </section>
        ) : isProduct ? (
          product ? (
            <ProductPage
              product={product}
              context={context}
              catalog={catalog}
            />
          ) : (
            <p role="status">Consultando la ficha…</p>
          )
        ) : path === "/campanas/verano-sin-colas" ? (
          <CampaignPage chapter={context.chapter} />
        ) : path === "/mi-cuenta" ? (
          <AccountPage copyId={context.copyId} />
        ) : path === "/mesa" ? (
          <RequestDesk context={context} />
        ) : path === "/practica/pedidos" ? (
          <PracticeOrdersPage context={context} />
        ) : path === "/practica/descripciones" ? (
          <DescriptionsPage context={context} />
        ) : path === "/campanas/mensaje" ? (
          <MessagePage context={context} />
        ) : path === "/resenas" ? (
          <ReviewsPage context={context} />
        ) : (
          <OrdersPage list={path === "/mis-pedidos"} context={context} />
        )}
      </main>
      <footer className="store-footer">
        <strong>última gota</strong>
        <p>Estás en la copia de investigación. Lara y el equipo siguen en tu otra pestaña.</p>
        <span>
          Cuando termines lo que viniste a comprobar, vuelve con el equipo. No introduzcas datos personales reales.
        </span>
      </footer>
    </div>
  );
}
