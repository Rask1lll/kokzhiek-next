import Cookies from "js-cookie";
function getPositiveFeedback(): string {
  const lang = Cookies.get("locale");
  if (lang === "kk") {
    const feedbacks = [
      "Сен дұрыс жауап бердің, осылай жалғастыр!",
      "Дұрыс, жарайсың!",
      "Өте жақсы, дұрыс!",
      "Тамаша, дұрыс жауап!",
      "Керемет, осылай жалғастыр!",
      "Жақсы жұмыс, дұрыс!",
      "Өте дұрыс, жарайсың!",
      "Табысты, осылай жалғастыр!",
    ];
    const random = Math.floor(Math.random() * feedbacks.length);
    return feedbacks[random];
  } else {
    const feedbacks = [
      "Правильный ответ, так держать!",
      "Правильно, молодец!",
      "Отлично, правильно!",
      "Замечательно, верный ответ!",
      "Классно, так держать!",
      "Хорошая работа, правильно!",
      "Верно, молодец!",
      "Успешно, продолжай в том же духе!",
    ];
    const random = Math.floor(Math.random() * feedbacks.length);
    return feedbacks[random];
  }
}

export { getPositiveFeedback };

function getNegativeFeedback(): string {
  const lang = Cookies.get("locale");
  if (lang === "kk") {
    const feedbacks = [
      "Әзірге дұрыс емес, тағы бір қарап шық.",
      "Аздап қателестің, қайталап көр.",
      "Дұрыс емес, бірақ сен үйреніп жатырсың. Тағы бір рет!",
      "Жауап басқаша, тағы ойланып көр.",
    ];
    const random = Math.floor(Math.random() * feedbacks.length);
    return feedbacks[random];
  } else {
    const feedbacks = [
      "Пока неверно, посмотри ещё раз.",
      "Есть ошибка, попробуй ещё.",
      "Неверно, но так и учатся. Ещё раз!",
      "Ответ другой, подумай ещё.",
    ];
    const random = Math.floor(Math.random() * feedbacks.length);
    return feedbacks[random];
  }
}

export { getNegativeFeedback };
