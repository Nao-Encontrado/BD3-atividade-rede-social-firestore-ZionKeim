
const express = require("express");
const http = require("http");
const path = require("path");
const { Server } = require("socket.io");

const { initializeApp, cert } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");
const serviceAccount = require("./firebaseKey.json");
initializeApp({
    credential: cert(serviceAccount)
});

console.log("Firebase conectado ao projeto:", serviceAccount.project_id);

const db = getFirestore();

const app = express();
const server = http.createServer(app);
const io = new Server(server);


app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(express.static(path.join(__dirname, "public")));

app.get("/", (req, res) => {
    res.render("index");
});
io.on("connection", (socket) => {
    console.log("Usuário conectado:", socket.id);

    
    async function carregarPosts() {
        try {
            const resultado = await db
                .collection("posts")
                .orderBy("criadoEm", "asc")
                .get();

            const posts = resultado.docs.map((documento) => ({
                id: documento.id,
                ...documento.data()
            }));

            socket.emit("previousMessage", posts);

        } catch (erro) {
            console.error("Erro ao buscar posts:", erro);
            socket.emit("postError", "Erro ao carregar publicações.");
        }
    }

    carregarPosts();

    socket.on("sendMessage", async (dados, responder) => {
        const confirmar =
            typeof responder === "function" ? responder : () => {};

        try {
            if (
                !dados ||
                typeof dados.titulo !== "string" ||
                typeof dados.texto !== "string"
            ) {
                confirmar({ ok: false, mensagem: "Dados inválidos." });
                return;
            }

            const titulo = dados.titulo.trim();
            const texto = dados.texto.trim();

            if (!titulo || !texto ||
                titulo.length > 100 ||
                texto.length > 2000) {
                confirmar({
                    ok: false,
                    mensagem: "Verifique o título e o texto."
                });
                return;
            }

            const novoPost = {
                titulo: titulo,
                texto: texto,
                criadoEm: Date.now()
            };

            const referencia = await db
                .collection("posts")
                .add(novoPost);


            io.emit("receivedMessage", {
                id: referencia.id,
                ...novoPost
            });

            confirmar({ ok: true });

        } catch (erro) {
            console.error("Erro ao salvar post:", erro);
            confirmar({
                ok: false,
                mensagem: "Erro ao salvar publicação."
            });
        }
    });

    socket.on("disconnect", () => {
        console.log("Usuário desconectado:", socket.id);
    });
});


const PORT = 3000;

server.listen(PORT, () => {
    console.log(`Servidor rodando em http://localhost:${PORT}`);
});
