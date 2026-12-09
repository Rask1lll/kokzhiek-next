"use client";
import { ChapterHeader } from "@/widgets/chapter-header";
import { Navigation } from "@/widgets/navigation";
import { usePathname } from "@/shared/lib/navigation";
import { AlertContainer } from "@/shared/ui/alert";
import { ConfirmHost } from "@/shared/ui/confirm";
import { ModalWindow } from "@/shared/ui/dialog";

export function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  // У главы своя шапка, у печати её нет совсем
  const isChapter = pathname.startsWith("/books/book/chapter");
  const isPrint = pathname.startsWith("/books/book/print");

  return (
    <>
      <ModalWindow />
      {isChapter ? <ChapterHeader /> : !isPrint && <Navigation />}
      <AlertContainer />
      <ConfirmHost />
      {children}
    </>
  );
}
