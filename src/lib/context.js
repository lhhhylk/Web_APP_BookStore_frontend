import React, { createContext, useRef } from "react";

export const UserContext = createContext({
    user: null,
    setUser: () => {},
    ws: null,
    connectWebSocket: () => {},
    disconnectWebSocket: () => {},
    isConnected: false,
    sendMessage: () => {},
});