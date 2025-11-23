const users = [
  /*
  {
    id: 1,
    username: "admin",
    email: "admin@admin.com",
    passwordHash: "COLE_AQUI_O_HASH",
    role: "admin",
  },
  */
];

let nextUserId = users.length ? Math.max(...users.map((u) => u.id)) + 1 : 1;

function addUser(user) {
  const newUser = {
    id: nextUserId++,
    username: user.username,
    email: user.email,
    passwordHash: user.passwordHash,
    role: user.role || "user",
  };
  users.push(newUser);
  return newUser;
}

function findByUsername(username) {
  return users.find((u) => u.username === username) || null;
}

module.exports = {
  addUser,
  findByUsername,
};
