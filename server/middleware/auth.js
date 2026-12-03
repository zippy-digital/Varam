import jwt from "jsonwebtoken";

const guestAccessEnabled = () =>
  process.env.NODE_ENV !== "production" && process.env.ENABLE_ADMIN_GUEST_ACCESS !== "false";

function requireRoles(roles) {
  return (req, res, next) => {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) return res.status(401).json({ message: "Authentication required" });
    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      if (!roles.includes(payload.role) || (payload.role === "guest" && !guestAccessEnabled())) {
        return res.status(403).json({ message: "Forbidden" });
      }
      req.admin = payload;
      next();
    } catch {
      return res.status(401).json({ message: "Invalid or expired token" });
    }
  };
}

export const requireAdmin = requireRoles(["admin"]);
export const requireAdminOrGuest = requireRoles(["admin", "guest"]);