package utils

import (
	"fmt"
	"strings"
)

// Letras acentuadas e suas versões sem acento, posição a posição. A mesma
// tabela é usada no Go (termo buscado) e no SQL (coluna), então os dois lados
// são normalizados do mesmo jeito.
const (
	searchAccents = "áàâãäåéèêëíìîïóòôõöúùûüçñýÿÁÀÂÃÄÅÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇÑÝ"
	searchPlain   = "aaaaaaeeeeiiiiooooouuuucnyyAAAAAAEEEEIIIIOOOOOUUUUCNY"
)

var searchReplacer = func() map[rune]rune {
	from, to := []rune(searchAccents), []rune(searchPlain)
	if len(from) != len(to) {
		panic("utils: tabelas de acentos com tamanhos diferentes")
	}

	replacer := make(map[rune]rune, len(from))
	for i, r := range from {
		replacer[r] = to[i]
	}
	return replacer
}()

// NormalizeSearch deixa só letras minúsculas sem acento e números, para que
// "xbacon", "X bacon" e "x-bácon" encontrem "X-Bacon".
func NormalizeSearch(term string) string {
	var b strings.Builder
	for _, r := range term {
		if plain, ok := searchReplacer[r]; ok {
			r = plain
		}
		if r >= 'A' && r <= 'Z' {
			r += 'a' - 'A'
		}
		if (r >= 'a' && r <= 'z') || (r >= '0' && r <= '9') {
			b.WriteRune(r)
		}
	}
	return b.String()
}

// SearchableColumn é a expressão SQL que normaliza a coluna como NormalizeSearch.
// Use com LIKE e um termo já normalizado, que só tem [a-z0-9] e dispensa escape.
func SearchableColumn(column string) string {
	return fmt.Sprintf(
		"regexp_replace(lower(translate(%s, '%s', '%s')), '[^a-z0-9]', '', 'g')",
		column, searchAccents, searchPlain,
	)
}
