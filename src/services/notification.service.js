import api from "./api";

const notificationService = {
    getNotifications(page = 1, limit = 20) {
        return api.get(`/notifications?page=${page}&limit=${limit}`);
    },
    getUnreadCount() {
        return api.get("/notifications/unread-count");
    },
    markAsRead(id) {
        return api.patch(`/notifications/read/${id}`);
    },
    markAllAsRead() {
        return api.patch("/notifications/read-all");
    },
};

export default notificationService;
