<<<<<<< HEAD
import { screen } from '@testing-library/react';
import App from './App';
import { render } from './test-utils';

test('renders learn react link', () => {
  render(<App />);
  const linkElement = screen.getByText(/learn react/i);
  expect(linkElement).toBeInTheDocument();
});
=======
import { screen } from '@testing-library/react';
import App from './App';
import { render } from './test-utils';

test('renders learn react link', () => {
  render(<App />);
  const linkElement = screen.getByText(/learn react/i);
  expect(linkElement).toBeInTheDocument();
});
>>>>>>> 2e924de90e3fbd26633bb9d1c25e7477b9ab36e6
