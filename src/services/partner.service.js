import api from "./api";

const partnerService = {
    // Public — active developer logos for the partners marquee (point 21)
    getActive() {
        return api.get("/partners");
    },
};

export default partnerService;
