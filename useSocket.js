import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000";

/**
 * Custom React hook for Socket.IO connection.
 * Handles:
 *  - Auto-connect on mount
 *  - Auto-reconnect (built into socket.io-client)
 *  - Duplicate event prevention using a seenIds Set
 *  - Cleans up on unmount
 */
const useSocket = (onNewFeed) => {
  const socketRef = useRef(null);
  const seenIds = useRef(new Set()); // Bonus: prevent duplicate events
  const [connected, setConnected] = useState(false);
  const [liveCount, setLiveCount] = useState(0);

  useEffect(() => {
    // Create socket connection
    const socket = io(BACKEND_URL, {
      reconnection: true,           // Bonus: auto reconnect
      reconnectionAttempts: 10,     // try up to 10 times
      reconnectionDelay: 1000,      // wait 1s between retries
      reconnectionDelayMax: 5000,   // max wait 5s
    });

    socketRef.current = socket;

    socket.on("connect", () => {
      console.log("🔌 Socket connected:", socket.id);
      setConnected(true);

      // Bonus: notify server this is a reconnect (if it was already connected before)
      if (seenIds.current.size > 0) {
        socket.emit("client_reconnected", { socketId: socket.id });
      }
    });

    socket.on("disconnect", (reason) => {
      console.log("❌ Socket disconnected:", reason);
      setConnected(false);
    });

    // Bonus: handle reconnect attempts
    socket.on("reconnect_attempt", (attempt) => {
      console.log(`🔄 Reconnect attempt #${attempt}`);
    });

    socket.on("reconnect", () => {
      console.log("✅ Reconnected to server");
      setConnected(true);
    });

    // Listen for new feed events
    socket.on("new_feed", (feed) => {
      // Bonus: deduplicate — if we already processed this feed ID, skip it
      if (seenIds.current.has(feed._id)) {
        console.log("⚠️ Duplicate event ignored:", feed._id);
        return;
      }
      seenIds.current.add(feed._id);
      console.log("📨 New feed received:", feed.title);
      if (onNewFeed) onNewFeed(feed);
    });

    // Live viewer count
    socket.on("connection_count", ({ count }) => {
      setLiveCount(count);
    });

    // Cleanup on unmount
    return () => {
      socket.disconnect();
    };
  }, []); // run once on mount

  return { connected, liveCount };
};

export default useSocket;
