PLUGIN := pathfinder-session
OUTPUT := dist/$(PLUGIN)
FILES := main.js manifest.json styles.css

.PHONY: build lint test check package release update-index clean

build:
	node scripts/build.mjs

# Resolve the shared config from the same temporary npm install as Stylelint.
lint:
	npm exec --yes --ignore-scripts --package=stylelint@17.13.0 --package=stylelint-config-obsidianmd@0.1.0 -- \
		sh -c 'stylelint --config-basedir "$$(dirname "$$(command -v stylelint)")" --max-warnings 0 styles.css'

check: test lint

test: build
	node --check $(OUTPUT)/main.js
	node --test tests/plugin.test.cjs
	node -e 'const m = require("./manifest.json"); const lock = require("./package-lock.json"); if (m.version !== lock.version || m.version !== lock.packages[""].version || m.id !== "$(PLUGIN)" || m.version !== require("./package.json").version) throw Error("Sprawdź ID wtyczki i zgodność wersji manifest.json oraz package.json")'

package: check
	rm -f dist/$(PLUGIN).zip
	cd dist && zip -q $(PLUGIN).zip $(addprefix $(PLUGIN)/,$(FILES))

release: check
	@git diff --quiet HEAD -- manifest.json package.json package-lock.json || { echo "Zacommituj zmiany wersji przed wydaniem."; exit 1; }
	@set -e; \
	version=$$(node -p "require('./manifest.json').version"); \
	echo "$$version" | grep -Eq '^[0-9]+\.[0-9]+\.[0-9]+$$' || { echo "Oczekiwano wersji X.Y.Z"; exit 1; }; \
	if git show-ref --verify --quiet "refs/tags/$$version"; then \
		[ "$$(git rev-parse "refs/tags/$$version^{commit}")" = "$$(git rev-parse HEAD)" ] || { echo "Tag $$version wskazuje inny commit."; exit 1; }; \
	else \
		git tag "$$version" HEAD; \
	fi; \
	git push origin "refs/tags/$$version"

update-index:
	node scripts/update-index.mjs

clean:
	rm -rf $(OUTPUT) dist/$(PLUGIN).zip
