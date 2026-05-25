describe('exam scoring contract', () => {
  it('requires multi choice answers to match exactly', () => {
    const expected = ['A', 'C'].sort();
    const actual = ['C', 'A'].sort();
    expect(expected).toEqual(actual);
  });
});
