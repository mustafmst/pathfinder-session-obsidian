PLUGIN := pathfinder-session
OUTPUT := dist/$(PLUGIN)
FILES := main.js manifest.json styles.css

.PHONY: build check package update-index clean

build:
	node scripts/build.mjs

check: build
	node --check $(OUTPUT)/main.js
	node -e 'const m = require("./manifest.json"); if (m.id !== "$(PLUGIN)" || m.version !== require("./package.json").version) throw Error("Sprawdź ID wtyczki i zgodność wersji manifest.json oraz package.json")'

package: check
	rm -f dist/$(PLUGIN).zip
	cd dist && zip -q $(PLUGIN).zip $(addprefix $(PLUGIN)/,$(FILES))

update-index:
	node scripts/update-index.mjs

clean:
	rm -rf $(OUTPUT) dist/$(PLUGIN).zip
