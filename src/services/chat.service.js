import api from "./api";

const chatService = {
    getKnowledge() {
        return api.get("/chat/knowledge");
    },
};

export default chatService;
