import {

    createContext,

    useContext,

    useEffect,

    useState

} from "react";
import profileService from "../services/profile.service";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {

    const [user, setUser] = useState(null);

    const [token, setToken] = useState(null);

    const [loading, setLoading] = useState(true);

    useEffect(() => {

        const savedToken = localStorage.getItem("token");

        const savedUser = localStorage.getItem("user");

        if (savedToken && savedUser) {

            setToken(savedToken);

            const parsed = JSON.parse(savedUser);

            setUser(parsed);

            // Freshen name/photo from server so the header avatar stays current
            // (profile photo may have been uploaded after this user was cached).
            profileService.getProfile()
                .then((res) => {
                    const fresh = res?.data?.data;
                    if (!fresh || fresh.id == null) return;
                    setUser((prev) => {
                        const merged = { ...(prev || {}), ...fresh };
                        localStorage.setItem("user", JSON.stringify(merged));
                        if (fresh.role_name) localStorage.setItem("role", fresh.role_name);
                        return merged;
                    });
                })
                .catch(() => { /* offline/401 — keep cached user */ });

        }

        setLoading(false);

    }, []);

    // ===========================
    // Login
    // ===========================

    const login = (userData, accessToken) => {

        localStorage.setItem(

            "token",

            accessToken

        );

        localStorage.setItem(

            "user",

            JSON.stringify(userData)

        );

        localStorage.setItem(

            "role",

            userData.role_name

        );

        setUser(userData);

        setToken(accessToken);

    };

    // ===========================
    // Logout
    // ===========================

    const logout = () => {

        localStorage.removeItem("token");

        localStorage.removeItem("user");

        localStorage.removeItem("role");

        setUser(null);

        setToken(null);

    };

    // ===========================
    // Update User
    // ===========================

    const updateUser = (userData) => {

        localStorage.setItem(

            "user",

            JSON.stringify(userData)

        );

        localStorage.setItem(

            "role",

            userData.role_name

        );

        setUser(userData);

    };

    return (

        <AuthContext.Provider

            value={{

                user,

                token,

                loading,

                login,

                logout,

                updateUser,

                isAuthenticated: !!token

            }}

        >

            {children}

        </AuthContext.Provider>

    );

};

export const useAuth = () => useContext(AuthContext);