import { renderSidebar } from "./sidebar.js";
import { renderDashboard } from "./dashboard.js";
import { renderNovaMateria } from "./novaMateria.js?v=6";
import { renderListarMaterias } from "./listarMaterias.js?v=2";
import { renderCadastrarAdm } from "./cadastrarAdm.js";
import { renderGerenciarAdms } from "./gerenciarAdms.js?v=2";
import { renderComentariosAdmin } from "./comentariosAdmin.js?v=3";
import { renderRevisarMateria } from "./revisarMateria.js";
import { renderEditarPerfil } from "./profile/editarPerfil.js";
import { renderRelatoriosAdmin } from "./relatoriosAdmin.js?v=4";
import { renderFerramentasAdmin } from "./ferramentasAdmin.js?v=4";
import { instalarModaisGlobais, mostrarModal } from "../utils/modal.js";
import { inicializarPushPublicacoes } from "../services/pushService.js";

import {
  buscarAudiobook,
  renderFormularioAudiobook,
  renderListarAudiobooks
} from "./audiobooksAdmin.js?v=3";
import { buscarTrilhaSonora, renderFormularioTrilhaSonora, renderListarTrilhasSonoras } from "./trilhasSonorasAdmin.js?v=3";
import { buscarBooktrailer, renderFormularioBooktrailer, renderListarBooktrailers } from "./booktrailersAdmin.js?v=4";

import {
  buscarPost,
  contarPostsPorStatus,
  excluirPost,
  publicarAgendadosVencidos
} from "../services/postsService.js";

import {
  fazerLogin,
  fazerLogout,
  enviarRecuperacaoSenha,
  carregarAdminAtual,
  observarAdminAuth
} from "./auth/login.js";

import {
  limparSessao
} from "./auth/session.js";

import {
  podePublicar,
  podeEditar,
  podeExcluir,
  podeGerenciarAdmins,
  podeRevisar,
  podeModerarComentarios,
  podeAcessarRelatorios
} from "./auth/permissions.js";

const app = document.getElementById("adminApp");

let usuarioAtual = null;
let tipoListaAtual = "todas";
let primeiraSincroniaAuth = true;

const TITULOS_PAGINAS = {
  dashboard: "Painel",
  novaMateria: "Nova Matéria",
  materiasPublicadas: "Matérias Publicadas",
  materiasRascunho: "Matérias em Rascunho",
  materiasRevisar: "Matérias a Revisar",
  listarMaterias: "Todas as Matérias",
  novoAudiobook: "Novo Audiobook",
  listarAudiobooks: "Audiobooks",
  novaTrilhaSonora: "Nova Trilha Sonora",
  listarTrilhasSonoras: "Trilhas Sonoras",
  novoBooktrailer: "Novo BookTrailer",
  listarBooktrailers: "BookTrailers",
  comentarios: "Comentários",
  relatorios: "Relatórios",
  ferramentas: "Saúde e backup",
  cadastrarAdm: "Cadastrar ADM",
  gerenciarAdms: "Gerenciar ADMs",
  editarPerfil: "Editar Perfil"
};

instalarModaisGlobais();

function renderCarregandoInicial() {
  app.innerHTML = `
    <section class="admin-login">
      <div class="admin-login-card">
        <img src="/assets/images/logo-diario-lunar.png" alt="Diário Lunar">
        <p>Carregando sessao...</p>
      </div>
    </section>
  `;
}

function mostrarCarregando(texto = "Carregando...") {
  document.getElementById("adminPage").innerHTML = `
    <div class="admin-card">
      <p>${texto}</p>
    </div>
  `;
}

function mostrarErro(error, contexto = "Erro") {
  console.error(contexto, error);

  document.getElementById("adminPage").innerHTML = `
    <div class="admin-card">
      <h1>Erro ao carregar</h1>

      <p>
        Ocorreu um erro nesta tela. Abra o console do navegador para ver os detalhes.
      </p>

      <pre style="white-space:pre-wrap; background:#f8fafc; padding:15px; border-radius:12px; margin-top:15px;">
${error?.message || error || "Erro desconhecido"}
      </pre>
    </div>
  `;
}

function atualizarUsuarioPainel(novoUsuario) {
  usuarioAtual = novoUsuario;
  renderPainel(usuarioAtual);
}

function atualizarSidebar(usuario) {
  const sidebar = document.querySelector(".admin-sidebar");

  if (!sidebar) return;

  sidebar.outerHTML = renderSidebar(usuario);
  ativarMenu();
  ativarLogout();
}

async function sincronizarUsuarioAtual() {
  const usuario = await carregarAdminAtual();

  if (!usuario) {
    usuarioAtual = null;
    renderLogin();
    return null;
  }

  usuarioAtual = usuario;
  atualizarSidebar(usuario);

  return usuario;
}

function renderLogin() {
  document.title = "Entrar no Painel - Diário Lunar";

  app.innerHTML = `
    <section class="admin-login">
      <div class="admin-login-card">
        <img src="/assets/images/logo-diario-lunar.png" alt="Diário Lunar">

        <h1>Entrar na Área ADM</h1>

        <p>Digite suas credenciais para acessar.</p>

        <label>E-mail</label>

        <input
          id="loginEmail"
          type="email"
          placeholder="Digite seu e-mail"
        >

        <label>Senha</label>

        <input
          id="loginSenha"
          type="password"
          placeholder="Digite sua senha"
        >

        <button
          id="recuperarSenhaBtn"
          class="login-recuperar-senha"
          type="button"
        >
          Esqueci minha senha
        </button>

        <button
          id="loginBtn"
          class="btn btn-gradient"
        >
          Entrar
        </button>

        <p
          id="loginErro"
          class="login-erro"
        ></p>
      </div>
    </section>
  `;

  const emailInput = document.getElementById("loginEmail");
  const senhaInput = document.getElementById("loginSenha");
  const loginBtn = document.getElementById("loginBtn");
  const recuperarSenhaBtn = document.getElementById("recuperarSenhaBtn");
  const loginErro = document.getElementById("loginErro");

  loginBtn.onclick = async () => {
    const email = emailInput.value.trim();
    const senha = senhaInput.value.trim();

    const resultado = await fazerLogin(email, senha);

    if (!resultado.sucesso) {
      loginErro.innerText = resultado.mensagem;
      return;
    }

    renderPainel(resultado.usuario);
  };

  recuperarSenhaBtn.onclick = async () => {
    recuperarSenhaBtn.disabled = true;
    recuperarSenhaBtn.innerText = "Enviando...";
    loginErro.innerText = "";

    const resultado = await enviarRecuperacaoSenha(emailInput.value);

    recuperarSenhaBtn.disabled = false;
    recuperarSenhaBtn.innerText = "Esqueci minha senha";

    if (!resultado.sucesso) {
      loginErro.innerText = resultado.mensagem;
      emailInput.focus();
      return;
    }

    await mostrarModal({
      titulo: "Recuperação de senha",
      mensagem: resultado.mensagem,
      tipo: "success",
      textoBotao: "Entendi"
    });
  };

  [emailInput, senhaInput].forEach((input) => {
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        loginBtn.click();
      }
    });
  });
}

function mostrarSemPermissao() {
  document.getElementById("adminPage").innerHTML = `
    <div class="admin-card">
      <h1>Acesso negado</h1>
      <p>Você não tem permissão para acessar esta área.</p>
    </div>
  `;
}

async function abrirDashboard() {
  try {
    mostrarCarregando("Carregando dashboard...");

    await publicarAgendadosVencidos(usuarioAtual);

    document.getElementById("adminPage").innerHTML =
      await renderDashboard(usuarioAtual);

    await notificarMateriasParaRevisao(usuarioAtual);

  } catch (error) {
    mostrarErro(error, "Erro no dashboard");
  }
}

async function notificarMateriasParaRevisao(usuario) {
  const marcacao = [
    usuario?.cargo,
    usuario?.nomenclatura,
    usuario?.role
  ].join(" ").toLowerCase();
  const editorChefe = marcacao.includes("editor-chefe") || marcacao.includes("editor chefe");

  if (!podeRevisar(usuario) && !editorChefe) return;

  const chave = `notificacao_revisao_${usuario.id || usuario.email || "adm"}`;

  if (sessionStorage.getItem(chave)) return;

  const total = await contarPostsPorStatus("em_revisao");

  if (total <= 0) return;

  sessionStorage.setItem(chave, "true");

  const revisarAgora = await window.confirmarModal({
    titulo: "Matérias aguardando revisão",
    mensagem: total === 1
      ? "Existe 1 matéria aguardando revisão no painel."
      : `Existem ${total} matérias aguardando revisão no painel.`,
    textoConfirmar: "Revisar Matérias",
    textoCancelar: "Fechar Aviso"
  });

  if (revisarAgora) {
    await navegarPara("materiasRevisar");
  }
}

async function abrirNovaMateria(postExistente = null) {
  try {
    if (!postExistente && !podePublicar(usuarioAtual)) {
      mostrarSemPermissao();
      return;
    }

    if (postExistente && !podeEditar(usuarioAtual)) {
      mostrarSemPermissao();
      return;
    }

    mostrarCarregando("Carregando editor...");

    const html = await renderNovaMateria(
      usuarioAtual,
      postExistente
    );

    document.getElementById("adminPage").innerHTML = html;

  } catch (error) {
    mostrarErro(error, "Erro ao abrir editor");
  }
}

async function abrirListarMaterias(tipo = "todas") {
  try {
    tipoListaAtual = tipo;

    if (
      !podePublicar(usuarioAtual) &&
      !podeEditar(usuarioAtual) &&
      !podeExcluir(usuarioAtual) &&
      !podeRevisar(usuarioAtual)
    ) {
      mostrarSemPermissao();
      return;
    }

    mostrarCarregando("Carregando matérias...");

    await publicarAgendadosVencidos(usuarioAtual);

    const html = await renderListarMaterias(
      usuarioAtual,
      () => abrirListarMaterias(tipo),
      tipo
    );

    document.getElementById("adminPage").innerHTML = html;

    ativarAcoesMaterias();

  } catch (error) {
    mostrarErro(error, "Erro ao listar matérias");
  }
}

async function abrirRevisarMateria(postId) {
  try {
    if (!podeRevisar(usuarioAtual)) {
      mostrarSemPermissao();
      return;
    }

    mostrarCarregando("Carregando revisão...");

    const html = await renderRevisarMateria(
      postId,
      usuarioAtual,
      (destino = "revisao") => abrirListarMaterias(destino)
    );

    document.getElementById("adminPage").innerHTML = html;

  } catch (error) {
    mostrarErro(error, "Erro ao abrir revisão");
  }
}

async function abrirFormularioAudiobook(audiobookAtual = null) {
  try {
    if (!podePublicar(usuarioAtual) && !podeEditar(usuarioAtual)) {
      mostrarSemPermissao();
      return;
    }

    mostrarCarregando("Carregando editor de audiobook...");

    document.getElementById("adminPage").innerHTML =
      await renderFormularioAudiobook(
        audiobookAtual,
        abrirListaAudiobooks
      );

  } catch (error) {
    mostrarErro(error, "Erro ao abrir formulário de audiobook");
  }
}

async function abrirListaAudiobooks() {
  try {
    if (
      !podePublicar(usuarioAtual) &&
      !podeEditar(usuarioAtual) &&
      !podeExcluir(usuarioAtual)
    ) {
      mostrarSemPermissao();
      return;
    }

    mostrarCarregando("Carregando audiobooks...");

    document.getElementById("adminPage").innerHTML =
      await renderListarAudiobooks(
        abrirFormularioAudiobook,
        abrirListaAudiobooks
      );

  } catch (error) {
    mostrarErro(error, "Erro ao listar audiobooks");
  }
}

async function abrirFormularioTrilha(atual = null) {
  if (!podePublicar(usuarioAtual) && !podeEditar(usuarioAtual)) return mostrarSemPermissao();
  mostrarCarregando("Carregando editor de trilha sonora...");
  document.getElementById("adminPage").innerHTML = await renderFormularioTrilhaSonora(atual, abrirListaTrilhas);
}

async function abrirListaTrilhas() {
  if (!podePublicar(usuarioAtual) && !podeEditar(usuarioAtual) && !podeExcluir(usuarioAtual)) return mostrarSemPermissao();
  mostrarCarregando("Carregando trilhas sonoras...");
  document.getElementById("adminPage").innerHTML = await renderListarTrilhasSonoras(abrirFormularioTrilha, abrirListaTrilhas);
}

async function abrirFormularioBooktrailer(atual = null) {
  if (!podePublicar(usuarioAtual) && !podeEditar(usuarioAtual)) return mostrarSemPermissao();
  mostrarCarregando("Carregando editor de BookTrailer...");
  document.getElementById("adminPage").innerHTML = await renderFormularioBooktrailer(atual, abrirListaBooktrailers);
}

async function abrirListaBooktrailers() {
  if (!podePublicar(usuarioAtual) && !podeEditar(usuarioAtual) && !podeExcluir(usuarioAtual)) return mostrarSemPermissao();
  mostrarCarregando("Carregando BookTrailers...");
  document.getElementById("adminPage").innerHTML = await renderListarBooktrailers(abrirFormularioBooktrailer, abrirListaBooktrailers);
}

async function abrirComentarios() {
  try {
    if (!podeModerarComentarios(usuarioAtual)) {
      mostrarSemPermissao();
      return;
    }

    mostrarCarregando("Carregando comentários...");

    document.getElementById("adminPage").innerHTML =
      await renderComentariosAdmin(abrirComentarios);

  } catch (error) {
    mostrarErro(error, "Erro nos comentários");
  }
}

async function abrirRelatorios() {
  try {
    if (!podeAcessarRelatorios(usuarioAtual)) {
      mostrarSemPermissao();
      return;
    }

    mostrarCarregando("Carregando relatórios...");

    document.getElementById("adminPage").innerHTML =
      await renderRelatoriosAdmin();

  } catch (error) {
    mostrarErro(error, "Erro nos relatórios");
  }
}

function abrirCadastrarAdm() {
  try {
    if (!podeGerenciarAdmins(usuarioAtual)) {
      mostrarSemPermissao();
      return;
    }

    document.getElementById("adminPage").innerHTML =
      renderCadastrarAdm(async () => {
        await abrirGerenciarAdms();
      });

  } catch (error) {
    mostrarErro(error, "Erro ao cadastrar ADM");
  }
}

async function abrirGerenciarAdms() {
  try {
    if (!podeGerenciarAdmins(usuarioAtual)) {
      mostrarSemPermissao();
      return;
    }

    mostrarCarregando("Carregando ADMs...");

    document.getElementById("adminPage").innerHTML =
      await renderGerenciarAdms(
        usuarioAtual,
        abrirGerenciarAdms
      );

  } catch (error) {
    mostrarErro(error, "Erro ao gerenciar ADMs");
  }
}

function abrirEditarPerfil() {
  try {
    document.getElementById("adminPage").innerHTML =
      renderEditarPerfil(
        usuarioAtual,
        atualizarUsuarioPainel
      );

  } catch (error) {
    mostrarErro(error, "Erro ao editar perfil");
  }
}

async function ativarAcoesMaterias() {
  document
    .querySelectorAll("[data-editar]")
    .forEach((botao) => {
      botao.onclick = async () => {
        try {
          if (!podeEditar(usuarioAtual)) {
            mostrarSemPermissao();
            return;
          }

          const id = botao.dataset.editar;
          const post = await buscarPost(id);

          if (!post) {
            alert("Matéria não encontrada.");
            return;
          }

          await abrirNovaMateria(post);

        } catch (error) {
          mostrarErro(error, "Erro ao editar matéria");
        }
      };
    });

  document
    .querySelectorAll("[data-revisar]")
    .forEach((botao) => {
      botao.onclick = async () => {
        const id = botao.dataset.revisar;
        await abrirRevisarMateria(id);
      };
    });

  document
    .querySelectorAll("[data-excluir]")
    .forEach((botao) => {
      botao.onclick = async () => {
        try {
          if (!podeExcluir(usuarioAtual)) {
            mostrarSemPermissao();
            return;
          }

          const id = botao.dataset.excluir;

          const confirmar = await window.confirmarModal({
                titulo: "Excluir matéria",
                mensagem: "Deseja realmente excluir esta matéria?",
                textoConfirmar: "Excluir"
              });

          if (!confirmar) return;

          await excluirPost(id);

            alert("Matéria excluída com sucesso.");

          await abrirListarMaterias(tipoListaAtual);

        } catch (error) {
          mostrarErro(error, "Erro ao excluir matéria");
        }
      };
    });
}

async function abrirPagina(pagina) {
  document.title = `${TITULOS_PAGINAS[pagina] || "Painel"} - Diário Lunar`;

  if (pagina === "dashboard") {
    await abrirDashboard();
    return;
  }

  if (pagina === "novaMateria") {
    const postId = new URLSearchParams(window.location.search).get("editar");

    if (postId) {
      const post = await buscarPost(postId);

      if (!post) {
        mostrarErro(new Error("Matéria não encontrada."));
        return;
      }

      await abrirNovaMateria(post);
      return;
    }

    await abrirNovaMateria();
    return;
  }

  if (pagina === "materiasPublicadas") {
    await abrirListarMaterias("publicadas");
    return;
  }

  if (pagina === "materiasPublicas") {
    await abrirListarMaterias("publicadas");
    return;
  }

  if (pagina === "materiasRascunho") {
    await abrirListarMaterias("rascunhos");
    return;
  }

  if (pagina === "materiasRevisar") {
    await abrirListarMaterias("revisao");
    return;
  }

  if (pagina === "listarMaterias") {
    await abrirListarMaterias("todas");
    return;
  }

  if (pagina === "novoAudiobook") {
    const audiobookId = new URLSearchParams(window.location.search).get("editar");

    if (audiobookId) {
      const audiobook = await buscarAudiobook(audiobookId);

      if (!audiobook) {
        mostrarErro(new Error("Audiobook não encontrado."));
        return;
      }

      await abrirFormularioAudiobook(audiobook);
      return;
    }

    await abrirFormularioAudiobook();
    return;
  }

  if (pagina === "listarAudiobooks") {
    await abrirListaAudiobooks();
    return;
  }

  if (pagina === "novaTrilhaSonora") {
    const id = new URLSearchParams(window.location.search).get("editar");
    await abrirFormularioTrilha(id ? await buscarTrilhaSonora(id) : null);
    return;
  }

  if (pagina === "listarTrilhasSonoras") {
    await abrirListaTrilhas();
    return;
  }

  if (pagina === "novoBooktrailer") {
    const id = new URLSearchParams(window.location.search).get("editar");
    await abrirFormularioBooktrailer(id ? await buscarBooktrailer(id) : null);
    return;
  }

  if (pagina === "listarBooktrailers") {
    await abrirListaBooktrailers();
    return;
  }

  if (pagina === "comentarios") {
    await abrirComentarios();
    return;
  }

  if (pagina === "relatorios") {
    await abrirRelatorios();
    return;
  }

  if (pagina === "ferramentas") {
    if (!podeGerenciarAdmins(usuarioAtual)) {
      mostrarErro(new Error("Você não tem permissão para acessar as ferramentas."));
      return;
    }

    document.getElementById("adminPage").innerHTML = renderFerramentasAdmin();
    return;
  }

  if (pagina === "cadastrarAdm") {
    abrirCadastrarAdm();
    return;
  }

  if (pagina === "gerenciarAdms") {
    await abrirGerenciarAdms();
    return;
  }

  if (pagina === "editarPerfil") {
    abrirEditarPerfil();
    return;
  }
}

function paginaDaUrl() {
  const pagina = new URLSearchParams(window.location.search).get("pagina");
  return TITULOS_PAGINAS[pagina] ? pagina : "dashboard";
}

function atualizarMenuAtivo(pagina) {
  document.querySelectorAll("[data-page]").forEach((item) => {
    const ativo = item.dataset.page === pagina;
    item.classList.toggle("admin-menu-active", ativo);

    if (ativo) {
      item.setAttribute("aria-current", "page");
      item.closest(".admin-submenu")?.classList.add("submenu-open");
    } else {
      item.removeAttribute("aria-current");
    }
  });
}

async function navegarPara(pagina, { substituir = false } = {}) {
  const paginaValida = TITULOS_PAGINAS[pagina] ? pagina : "dashboard";
  const url = new URL(window.location.href);
  url.searchParams.set("pagina", paginaValida);

  window.history[substituir ? "replaceState" : "pushState"](
    { pagina: paginaValida },
    "",
    url
  );

  await abrirPagina(paginaValida);
  atualizarMenuAtivo(paginaDaUrl());

  const sidebar = document.querySelector(".admin-sidebar");
  sidebar?.classList.remove("admin-sidebar-open");
  sidebar?.querySelector(".admin-menu-toggle")?.setAttribute("aria-expanded", "false");
  sidebar?.querySelector(".admin-menu-toggle i")?.classList.replace("fa-xmark", "fa-bars");
}

function ativarMenu() {
  const sidebar = document.querySelector(".admin-sidebar");
  const alternador = sidebar?.querySelector(".admin-menu-toggle");

  alternador?.addEventListener("click", () => {
    const aberto = sidebar.classList.toggle("admin-sidebar-open");

    alternador.setAttribute("aria-expanded", String(aberto));
    alternador.querySelector("i")?.classList.toggle("fa-bars", !aberto);
    alternador.querySelector("i")?.classList.toggle("fa-xmark", aberto);
  });

  document
    .querySelectorAll("[data-page]")
    .forEach((botao) => {
      botao.onclick = async (event) => {
        if (
          event.ctrlKey ||
          event.metaKey ||
          event.shiftKey ||
          event.altKey
        ) {
          return;
        }

        event.preventDefault();
        const usuario = await sincronizarUsuarioAtual();

        if (!usuario) return;

        const pagina = botao.dataset.page;
        await navegarPara(pagina);
      };
    });
}

function ativarLogout() {
  document.getElementById("logoutBtn").onclick = async () => {
    await fazerLogout();

    limparSessao();

    usuarioAtual = null;

    renderLogin();
  };
}

function renderPainel(usuario) {
  usuarioAtual = usuario;

  app.innerHTML = `
    <div class="admin-layout">

      ${renderSidebar(usuario)}

      <main class="admin-content">
        <div id="adminPage"></div>
      </main>

    </div>
  `;

  ativarMenu();
  ativarLogout();
  navegarPara(paginaDaUrl(), { substituir: true });
  inicializarPushPublicacoes(usuario);
}

window.addEventListener("popstate", async () => {
  if (!usuarioAtual) return;

  const usuario = await sincronizarUsuarioAtual();
  if (!usuario) return;

  const pagina = paginaDaUrl();
  await abrirPagina(pagina);
  atualizarMenuAtivo(pagina);
});

renderCarregandoInicial();

observarAdminAuth((usuario) => {
  if (usuario) {
    renderPainel(usuario);
    primeiraSincroniaAuth = false;
    return;
  }

  if (primeiraSincroniaAuth || usuarioAtual) {
    primeiraSincroniaAuth = false;
    usuarioAtual = null;
    renderLogin();
  }
});
