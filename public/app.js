
$(function () {

    // CONECTAR AO SERVIDOR
    const socket = io();

    const container = $(".posts_container");

    // EXIBIR UMA PUBLICAÇÃO NO HTML
    function renderizarPost(post) {

        // VERIFICAR SE JÁ FOI EXIBIDO
        const existente = container
            .find(".post_container")
            .filter(function () {
                return $(this).attr("data-id") === post.id;
            }).length > 0;

        if (existente) return;

        // CRIAR A DIV PRINCIPAL DO POST
        const elemento = $("<div>")
            .addClass("post_container")
            .attr("data-id", post.id);

        // CRIAR O TÍTULO
        const titulo = $("<h3>").text(post.titulo);

        // CRIAR O TEXTO
        const texto = $("<p>").text(post.texto);

        // FORMATAR A DATA
        const dataFormatada = new Date(post.criadoEm)
            .toLocaleString("pt-BR");

        const data = $("<span>").text(dataFormatada);

        // ADICIONAR OS ELEMENTOS
        elemento.append(titulo, texto, data);

        // ADICIONAR A PUBLICAÇÃO À PÁGINA
        container.append(elemento);
    }

    // RECEBER POSTS ANTIGOS
    socket.on("previousMessage", (posts) => {
        posts.forEach((post) => {
            renderizarPost(post);
        });
    });

    // RECEBER NOVOS POSTS
    socket.on("receivedMessage", (post) => {
        renderizarPost(post);
    });

    // ERRO DE CARREGAMENTO
    socket.on("postError", (mensagem) => {
        alert(mensagem);
    });

    // ENVIO DO FORMULÁRIO
    $("#frm_post").on("submit", function (event) {

        event.preventDefault();

        const titulo = $("#txt_titulo").val().trim();
        const texto = $("#txt_post").val().trim();

        if (!titulo || !texto) {
            alert("Preencha todos os campos!");
            return;
        }

        const formulario = this;

        // DESATIVAR O BOTÃO DURANTE O ENVIO
        $("#btn_postar").prop("disabled", true);

        socket.timeout(10000).emit(
            "sendMessage",
            { titulo, texto },
            (erro, resposta) => {

                $("#btn_postar").prop("disabled", false);

                if (erro) {
                    alert("Servidor sem resposta. Verifique sua conexão.");
                    return;
                }

                if (!resposta?.ok) {
                    alert(resposta?.mensagem || "Erro ao publicar.");
                    return;
                }

                // LIMPAR O FORMULÁRIO
                formulario.reset();

                // FECHAR O MODAL
                $("#myModal").hide();
            }
        );
    });
});
