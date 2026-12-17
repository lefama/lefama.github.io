# Members
MEMBER_DOCS= \
	members/member1/index members/member2/index members/member3/index

# Teaching
TEACHING_DOCS= \
	teaching/engr103/index teaching/engr103/spring2026/index teaching/engr103/python/algorithms/index teaching/engr103/python/basics/index teaching/engr103/python/strings/index teaching/engr103/python/functions/index teaching/engr103/cpp/algorithms/index teaching/engr103/cpp/basics/index teaching/engr103/cpp/strings/index teaching/engr103/cpp/functions/index teaching/ie521/index teaching/ie521/spring2026/index teaching/ie521/preliminaries/index teaching/ie521/preliminaries/proofs/index teaching/ie521/preliminaries/linear-algebra/index teaching/ie521/preliminaries/real-analysis/index teaching/ie521/intro-lp/index teaching/ie521/geometry/index teaching/ie521/simplex-1/index teaching/ie521/simplex-2/index teaching/ie425/index teaching/ie425/fall2026/index teaching/ie425/graphical/index teaching/ie425/intro/index teaching/ie425/lp-formulations/index teaching/ie425/ip-nlp-formulations/index teaching/ie425/computer/index teaching/ie425/simplex/index teaching/ie425/sensitivity/index teaching/ie425/networks/index teaching/ie425/metaheuristics/index teaching/ie599/index teaching/course1/index teaching/course2/index teaching/course3/index

# ENGR 103 has a parallel set of chapters in each language.
ENGR_TOPICS := branching loops lists grids files plotting review
ENGR_CHAPTERS := $(foreach lang,python cpp,$(foreach topic,$(ENGR_TOPICS),teaching/engr103/$(lang)/$(topic)/index))
TEACHING_DOCS += $(ENGR_CHAPTERS)

# Software
SOFTWARE_DOCS= \
	software/tool1/index software/tool2/index  software/tool3/index

# Research
RESEARCH_DOCS= \
	research/topic1/index research/topic2/index research/topic3/index research/applications/index research/algorithms/index research/algorithms/gradient-descent/index research/my-work/index research/optimization

# Math Olympiad problems
OLYMPIAD_DOCS= \
	matholympiad/algebra/index \
	matholympiad/combinatorics/index \
	matholympiad/geometry/index \
	matholympiad/numbertheory/index \
	$(OLYMPIAD_BOOK_DOCS)

# Math Olympiad problems shown in the book reader (10 per chapter)
OLYMPIAD_BOOK_DOCS= \
	$(foreach c,algebra combinatorics geometry numbertheory,$(foreach n,01 02 03 04 05 06 07 08 09 10,matholympiad/$(c)/p$(n)/index))

# All Jemdoc files
DOCS=index teaching members research service matholympiad publications software news talks contacts $(TEACHING_DOCS) $(MEMBER_DOCS) $(RESEARCH_DOCS) $(SOFTWARE_DOCS) $(OLYMPIAD_DOCS)

## HTML Files
HDOCS=$(addsuffix .html, $(DOCS))
PHDOCS=$(addprefix html/, $(HDOCS))

.PHONY : all
all : $(PHDOCS)
	rm -f html/*.jemdoc
	cp -f -r ./jemdoc/images ./html
	cp -f -r ./jemdoc/rss ./html
	cp -f -r ./eqs ./html | true
	@echo "Website building is complete !"

# Use the same overview and lesson navigation in the three study guides.
IE_PAGES := html/teaching/engr103/index.html $(filter html/teaching/ie425/% html/teaching/ie521/%,$(PHDOCS))
PAGE_CONFIG = website.conf
$(IE_PAGES): PAGE_CONFIG = ie-notes.conf
IE_ASSETS := html/teaching/ie-notes.css html/teaching/ie-reader.js
GUIDE_ASSETS := html/teaching/study-guides.css html/teaching/study-guides.js
$(IE_PAGES): ie-notes.conf | $(IE_ASSETS) $(GUIDE_ASSETS)

# The Olympiad problems use the same reader, with their own version of its script.
OLYMPIAD_PAGES := $(addprefix html/,$(addsuffix .html,$(OLYMPIAD_BOOK_DOCS)))
$(OLYMPIAD_PAGES): PAGE_CONFIG = olympiad-book.conf
$(OLYMPIAD_PAGES): olympiad-book.conf | $(IE_ASSETS) html/matholympiad/book.css

html/matholympiad/book.css: jemdoc/matholympiad/book.css
	mkdir -p $(@D)
	cp $< $@

# Load the programming tools only in the Python and C++ lessons.
ENGR_GUIDES := $(filter html/teaching/engr103/python/% html/teaching/engr103/cpp/%,$(PHDOCS))
$(ENGR_GUIDES): PAGE_CONFIG = engr-book.conf
$(ENGR_GUIDES): engr-book.conf | $(IE_ASSETS) $(GUIDE_ASSETS) html/teaching/engr-book.css

# Map the new single-file chapters to the same URLs as the original guides.
ENGR_NEW_PAGES := $(addprefix html/,$(addsuffix .html,$(ENGR_CHAPTERS)))
$(ENGR_NEW_PAGES): html/teaching/engr103/%/index.html: jemdoc/teaching/engr103/%.jemdoc jemdoc/jemdoc.css | html/teaching/engr103/practice.css
	mkdir -p $(@D)
	./jemdoc.py -c $(PAGE_CONFIG) -o $@ jemdoc/teaching/engr103/$*.jemdoc

html/teaching/engr103/practice.css: jemdoc/teaching/engr103/practice.css
	mkdir -p $(@D)
	cp $< $@

$(IE_ASSETS) $(GUIDE_ASSETS) html/teaching/engr-book.css: html/teaching/%: jemdoc/teaching/%
	mkdir -p $(@D)
	cp $< $@

html/%.html : jemdoc/%.jemdoc jemdoc/jemdoc.css
	$(eval HTML_FILE_PATH := $@)
	$(eval JEMDOC_FILE_PATH := $<)
	$(eval HTML_DIR := $(shell dirname $(HTML_FILE_PATH)))
	$(eval JEMDOC_DIR := $(shell dirname $(JEMDOC_FILE_PATH)))
	$(eval HTML_FILE_NAME := $(shell basename $(HTML_FILE_PATH)))
	$(eval JEMDOC_FILE_NAME := $(shell basename $(JEMDOC_FILE_PATH)))
	mkdir -p $(HTML_DIR)
	cp $(JEMDOC_DIR)/*.* $(HTML_DIR)
	rm -f $(HTML_DIR)/$(JEMDOC_FILE_NAME)
	./jemdoc.py -c $(PAGE_CONFIG) -o $@ $<

.PHONY : clean
clean :
	rm -f -r html/
	rm -f -r eqs/

.PHONY : install
install :
	curl https://jemdoc.jaboc.net/dist/jemdoc.py > ./jemdoc.py
	chmod +x ./jemdoc.py

.PHONY : pull
pull :
	git pull

.PHONY : push
push :
	git add .
	git commit -m"Some modifications"
	git push
	
.PHONY : publishall
publishall :
	$(eval ftp_site := mywebsite.com)
	$(eval FTP_MIRROR_PATH := html)
	$(eval USERNAME ?= $(shell read -p "FTP Username: " pwd; echo $$pwd))
	$(eval PASSWORD ?= $(shell read -p "FTP Password: " pwd; echo $$pwd))
	$(MAKE) pull
	lftp -e "set ftp:ssl-allow no; set xfer:clobber on; get /rss/news.rss; exit" -u $(USERNAME),$(PASSWORD) $(ftp_site)
	cp news.rss ./news_bkp/$(shell date --iso=seconds).rss	
	mv news.rss ./html/rss/
	$(MAKE) push -i
	$(MAKE) all	
	lftp -e "set ftp:ssl-allow no; mirror -Rne ./$(FTP_MIRROR_PATH) /; exit" -u $(USERNAME),$(PASSWORD) $(ftp_site)
	
	