import { redirect } from 'next/navigation';

export default function Home() {
  // The proxy gates everything; logged-in users land on the product list.
  redirect('/products');
}
