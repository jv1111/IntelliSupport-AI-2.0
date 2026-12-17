export async function temporary_delay(): Promise<void> {
  await new Promise<void>((resolve) => {
    setTimeout(resolve, 5000);
  });
}
