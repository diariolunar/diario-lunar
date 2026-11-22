function normalizarTexto(valor) {
  return String(valor || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

export function ativarBuscaPorTitulo({
  inputId,
  containerId,
  cardSelector,
  tituloSelector = "h3",
  resultadoId
}) {
  const input = document.getElementById(inputId);
  const container = document.getElementById(containerId);
  const resultado = document.getElementById(resultadoId);

  if (!input || !container) return;

  const filtrar = () => {
    const termo = normalizarTexto(input.value);
    const cards = [...container.querySelectorAll(cardSelector)];
    let visiveis = 0;

    cards.forEach((card) => {
      const titulo = normalizarTexto(card.querySelector(tituloSelector)?.textContent);
      const mostrar = !termo || titulo.includes(termo);
      card.hidden = !mostrar;
      if (mostrar) visiveis += 1;
    });

    if (resultado) {
      resultado.textContent = termo && visiveis === 0
        ? "Nenhuma publicação encontrada com esse título."
        : "";
    }
  };

  input.addEventListener("input", filtrar);
  filtrar();
}
