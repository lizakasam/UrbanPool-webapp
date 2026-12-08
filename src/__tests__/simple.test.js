// Simple White Box Tests

//Validate  Logic
describe('Validation', () => {
  
  const validate = (form) => {
    const e = {};
    if (!form.from?.trim()) e.from = 'Required';
    if (!form.to?.trim()) e.to = 'Required';
    if (form.from === form.to && form.from) e.to = 'Must differ';
    if (!form.departureDate) e.departureDate = 'Required';
    if (!form.pricePerSeat || form.pricePerSeat < 1) e.pricePerSeat = 'Invalid';
    return Object.keys(e).length === 0;
  };

  test('valid form passes', () => {
    expect(validate({ from: 'A', to: 'B', departureDate: '2024-03-15', pricePerSeat: 100 })).toBe(true);
  });

  test('missing fields fail', () => {
    expect(validate({ from: '', to: '', departureDate: '', pricePerSeat: 0 })).toBe(false);
  });

  test('same from/to fails', () => {
    expect(validate({ from: 'A', to: 'A', departureDate: '2024-03-15', pricePerSeat: 100 })).toBe(false);
  });
});

//  Loop Testing
describe('Loops', () => {
  


  test('filter - removes items', () => {
    const bookings = [{ status: 'accepted' }, { status: 'pending' }];
    const accepted = bookings.filter(b => b.status === 'accepted');
    expect(accepted.length).toBe(1);
  });

  test('reduce - sums values', () => {
    const rides = [{ bookings: [{ status: 'pending' }, { status: 'pending' }] }];
    const count = rides.reduce((a, r) => a + r.bookings.filter(b => b.status === 'pending').length, 0);
    expect(count).toBe(2);
  });

 
});


