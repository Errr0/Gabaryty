APILO: GABARYTY INPOST — Chrome / Edge

1. Rozpakuj ZIP. Nie usuwaj rozpakowanego folderu po instalacji.
2. Otwórz chrome://extensions (w Edge edge://extensions).
3. Włącz „Tryb dewelopera” i kliknij „Załaduj rozpakowane”.
4. Wybierz folder apilo-gabaryty zawierający manifest.json.
5. Otwórz ikonę rozszerzenia i dodaj regułę, np. EAN 5901234123457,
   1 sztuka → A. Dla 2 sztuk dodaj osobną regułę, np. → B.
6. Odśwież stronę „Wyślij przesyłki” w Apilo. Sprawdź widoczny status
   przy A/B/C, zanim samodzielnie zatwierdzisz przesyłkę.

Zwykle najwygodniej używać EAN, jeśli w kolumnie SKU/EAN pierwsza część
to „-”. Możesz też użyć SKU lub dokładnej nazwy z kolumny „Nazwa”.

Rozszerzenie dopasowuje gabaryt dla jednej paczki. Przy kilku pozycjach
może automatycznie zaznaczyć tylko C, jeśli choć jedna ma regułę C. W tabeli Apilo pomija osobny wiersz dostawy, jeśli może
go jednoznacznie dopasować do metody dostawy. Gdy nie ma reguły, brakuje
danych albo reguły są sprzeczne, pozostawia bieżący wybór bez zmian.
Ręczny wybór ma pierwszeństwo do przeładowania strony. Samo odświeżenie
może ponownie uruchomić automatyczny dobór.

Nie klika „Wyślij”, nie generuje etykiet, nie zmienia stanów ani ofert.
Pobiera szczegóły zamówień tylko z tego samego panelu Apilo, w ramach
Twojej sesji. Zapisuje lokalnie tylko listę reguł i ustawienie włącz/wyłącz.
Nie przesyła danych do zewnętrznego serwera.

IMPORT CSV (UTF-8; separator średnik lub przecinek):
typ;klucz;sztuki;gabaryt
EAN;5901234123457;1;A
SKU;MOJ-SKU;2;B
Nazwa;Dokładna nazwa produktu;1;C

Import łączy reguły z istniejącą listą. Ten sam typ, klucz i liczba sztuk
zostają zaktualizowane po potwierdzeniu. Przycisk „Zapisz kopię JSON”
pozwala zachować kopię listy.

KATALOG DO UZUPEŁNIENIA (od wersji 0.2)
Zaimportuj plik JSON przez „Importuj JSON lub CSV”. Puste gabaryty nie
zmieniają nic w Apilo i nie kasują istniejących A/B/C przy imporcie.
Wyszukaj produkt po EAN lub nazwie, użyj „Edytuj” i wpisz A/B/C po
sprawdzeniu rzeczywistej paczki. „Eksportuj JSON” zapisuje całą listę,
łącznie z pustymi wierszami. Wymiarów z feedu nie traktuj jako wymiarów
kartonu wysyłkowego.

Jeśli masz już starsze rozszerzenie, zrób kopię JSON, zastąp pliki w jego
dotychczasowym folderze i kliknij „Odśwież” w chrome://extensions.
Użycie tego samego folderu zachowuje identyfikator rozszerzenia.

PORÓWNANIA ILOŚCI (od wersji 0.3)
= 2 stosuje regułę tylko dla dwóch sztuk, > 2 dla trzech lub więcej,
a < 2 dla jednej. > 0 pasuje do każdej dodatniej liczby sztuk jednej
pozycji; używaj tylko wtedy, gdy rzeczywiście można użyć tej reguły.
Jeśli pasuje aktywna reguła „=”, ma pierwszeństwo nad „>” i „<”.
Jeśli pasujące reguły o tym samym pierwszeństwie wskazują różne
gabaryty, rozszerzenie niczego nie zaznacza.
Stary JSON i CSV bez operatora działają jako „=”.
JSON eksportuje operator w polu op. W CSV można dodać piątą kolumnę:
typ;klucz;sztuki;gabaryt;operator
EAN;5901234123457;2;C;>

WIERSZE DOSTAWY (od wersji 0.4)
Rozszerzenie pomija znane wiersze dostawy typu „Allegro Paczkomaty
InPost” także wtedy, gdy opis transportu w szczegółach jest inny.
Nie pomija pozycji z SKU/EAN, linkiem produktu ani miniaturą.
Przy kilku pozycjach sprawdź wymiary gotowej paczki.

ZAMÓWIENIA Z KILKOMA PRODUKTAMI (od wersji 0.5)
Jeśli choć jedna pozycja jednoznacznie pasuje do C dla swojej liczby
sztuk, formularz jednej paczki zaznaczy C nawet wtedy, gdy pozostałe
pozycje pasują do A/B albo nie mają reguły. Jeśli żadna nie pasuje do C,
rozszerzenie nie zmienia wyboru. Dla kilku paczek nie wybiera gabarytu.
Wybór C nie potwierdza, że wszystkie produkty zmieszczą się razem.

EKSPORT SELLASIST (od wersji 0.7)
Przycisk „Eksport Sellasist” obok „Eksportuj” pobiera plik
sellasist-gabaryty.csv: UTF-8 z BOM, średnik; EAN, Szerokość,
Głębokość, Wysokość. Wymiary są w cm: A = 8;38;64, B = 19;38;64,
C = 41;38;64. Głębokość odpowiada polu długości w Sellasist.
Są to umowne znaczniki gabarytu, nie zmierzone wymiary produktu.
Eksport dobiera regułę dla jednej sztuki z pierwszeństwem dokładnego
„=” nad zakresami. Pomija sprzeczne albo nieuzupełnione EAN, niepoprawne
kody i reguły SKU/Nazwa. Jeden wiersz na EAN; eksport dotyczy całej listy.
Nie zmienia zapisanych reguł ani zwykłego eksportu JSON.
W importerze dopasuj istniejące produkty po EAN i przypisz trzy kolumny
wymiarów do opakowania jednostkowego (jeśli pola są dostępne).
Nie twórz nowych produktów ani nie mapuj innych pól. Najpierw wykonaj
kopię zapasową wymiarów i sprawdź jedną pozycję. Umowne wymiary mogą
wpłynąć na inne integracje lub funkcje doboru kartonów, a reguły dla
wielu sztuk nie przenoszą się do wymiarów jednostkowych.
