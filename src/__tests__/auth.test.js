// Simple Auth Tests

// Mock Database
const users = [
  { id: 1, email: 'rahul@test.com', password: 'pass123', name: 'Rahul' }
];

// Token 
function genToken(user) { return `${user.id}.${user.email}.secret`; }
function checkToken(t) { return t === '1.rahul@test.com.secret'; }

// Login
function login(email, pass) {
  const user = users.find(u => u.email === email);
  if (!user) return { error: 'Not found' };
  if (user.password !== pass) return { error: 'Wrong password' };
  return { token: genToken(user), user: { email: user.email, name: user.name } };
}

// Tests
describe('Auth', () => {
  test('login success', () => {
    expect(login('admin@urbanpool.in', 'password').token).toBeDefined();
  });

  test('wrong password', () => {
    expect(login('admin@urbanpool', 'wrong').error).toBe('Wrong password');
  });

  test('user not found', () => {
    expect(login('nobody@test.com', 'pass').error).toBe('Not found');
  });

 
});
