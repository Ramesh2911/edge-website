import api from "./api";

const settingService = {
    // Public — copy keys for the website/app (point 17)
    getPublic() {
        return api.get("/settings/public");
    },
};

export default settingService;
