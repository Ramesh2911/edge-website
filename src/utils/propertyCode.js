// Property display code — EMR-00001 (derived from auto-increment id).
// Mirrors server helpers/common.js propertyCode().
export const propertyCode = (id) =>
    id === null || id === undefined || id === "" ? "" : `EMR-${String(id).padStart(5, "0")}`;

export default propertyCode;
