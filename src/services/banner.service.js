import api from "./api";

const bannerService = {
    // Public — active home hero banners (point 1)
    getActive() {
        return api.get("/banners");
    },
};

export default bannerService;
