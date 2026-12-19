// Escape user input before putting it into a RegExp so characters such as
// "(" or "*" are treated literally (prevents crashes and regex injection).
module.exports = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
