import api from "./api";

const dashboardService = {
    // Website user dashboard — stats + recent leads for the signed-in account.
    getAnalytics() {
        return api.get("/properties/dashboard/stats");
    },
    getRecentLeads() {
        return api.get("/properties/leads/interested");
    },
};

export default dashboardService;
