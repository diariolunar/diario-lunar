import { db } from "../config/firebase.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/12.12.1/firebase-firestore.js";
import { renderNavbar } from "../components/navbar.js";
import { renderFooter } from "../components/footer.js";
import { iniciarCurtidas } from "../post/curtidas.js?v=2";
import { iniciarComentarios } from "../post/comentarios.js?v=3";
import { instalarModaisGlobais } from "../utils/modal.js";

instalarModaisGlobais();

document.getElementById("navbar").innerHTML = renderNavbar();
document.getElementById("footer").innerHTML = renderFooter();
const container = document.getElementById("booktrailerDetalhe");
const id = new URLSearchParams(location.search).get("id");
function escapar(valor) { return String(valor || "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;"); }
function youtubeId(url) { const match = String(url || "").match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/); return match?.[1] || ""; }

async function carregar() {
  if (!id) { container.innerHTML = '<div class="empty-state"><h2>BookTrailer não encontrado</h2></div>'; return; }
  const snap = await getDoc(doc(db, "booktrailers", id));
  if (!snap.exists()) { container.innerHTML = '<div class="empty-state"><h2>BookTrailer não encontrado</h2></div>'; return; }
  const item = snap.data();
  if (item.status && item.status !== "publicado") { container.innerHTML = '<div class="empty-state"><h2>BookTrailer não encontrado</h2></div>'; return; }
  const video = youtubeId(item.youtubeUrl);
  document.title = `${item.titulo || "BookTrailer"} - Diário Lunar`;
  container.innerHTML = `<a class="btn" href="/booktrailers.html">← Voltar para BookTrailers</a>
    <article class="booktrailer-detalhe">
      <h1>${escapar(item.titulo || "Sem título")}</h1>
      <p class="booktrailer-autor"><b>Autor:</b> ${escapar(item.autor || "Não informado")}</p>
      ${video ? `<div class="youtube-player"><iframe src="https://www.youtube.com/embed/${video}" title="${escapar(item.titulo)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>` : '<p>Vídeo do YouTube não informado ou inválido.</p>'}
      <div class="media-rich-text booktrailer-descricao">${item.descricao || ""}</div>
    </article>
    <section class="interaction-box">
      <h3>Interação Lunar</h3>
      <input id="usuarioWattpad" placeholder="Seu usuário do Wattpad">
      <button id="salvarUsuarioBtn" class="btn">Salvar usuário</button>
      <br><br>
      <button id="curtirBtn" class="btn">❤️ Curtir (<span id="curtidas">${Number(item.curtidas) || 0}</span>)</button>
    </section>
    <section class="interaction-box">
      <h3>Comentários</h3>
      <textarea id="comentarioInput" maxlength="1000" placeholder="Escreva um comentário..."></textarea>
      <button id="comentarBtn" class="btn">Comentar</button>
      <div id="listaComentarios"></div>
    </section>`;

  const postId = `booktrailer_${id}`;
  const opcoes = {
    colecao: "booktrailers",
    idDocumento: id,
    tipo: "booktrailer",
    nome: "publicação"
  };
  await iniciarCurtidas(postId, opcoes);
  iniciarComentarios(postId, opcoes);
}
carregar();
