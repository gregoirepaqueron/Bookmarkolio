function formatTitle(title, maxLength) {
    if (title === undefined) return '';

    if (title.length > maxLength) {
        title = title.substring(0, maxLength - 1) + '...';
    }
    if (title.charAt(0) === ' ') {
        title = title.substring(1);
    }
    return title;
}

var BookmarksModule = {
    $elem: null,
    _groupBackID: 0,
    _mouseDownOnBookmark: false,
    _mouseMoveOnDocument: false,

    construct: function ($element) {
        this.$elem = $element;
        this._build();
    },

    _build: function () {
        var self = this;

        chrome.bookmarks.getTree(function (bookmarkTree) {
            var toolbarFolders = bookmarkTree[0].children[0].children;
            var otherFolders = bookmarkTree[0].children[1].children;

            var linksAloneCreated = false;
            var gutterSize = 30;

            // Toolbar bookmarks and folders
            for (var folderIndex = 0; folderIndex < toolbarFolders.length; folderIndex++) {
                var toolbarNode = toolbarFolders[folderIndex];

                if (toolbarNode.url === undefined) {
                    // It's a folder
                    self.$elem.append(
                        '<div class="cont" id="' +
                        folderIndex +
                        '"><div class="group-header"><div class="group_title">' +
                        formatTitle(toolbarNode.title, 23) +
                        '</div></div><ul><div class="indicator"></div></ul></div>'
                    );

                    for (
                        var childIndex = 0;
                        childIndex < toolbarNode.children.length;
                        childIndex++
                    ) {
                        self._addBookmarkInContainer(
                            toolbarNode.children[childIndex],
                            '#' + folderIndex,
                            'old'
                        );
                    }
                } else {
                    // It's a direct link in the toolbar
                    if (!linksAloneCreated) {
                        self._createLinksAloneContainer();
                        linksAloneCreated = true;
                    }
                    self._addBookmarkInContainer(toolbarNode, '#LinksAlone', 'old');
                }
            }

            // Other bookmarks
            if (otherFolders.length > 0) {
                self._createOtherBookmarksContainer();
            }
            for (var otherIndex = 0; otherIndex < otherFolders.length; otherIndex++) {
                self._addBookmarkInContainer(
                    otherFolders[otherIndex],
                    '#OtherBookmarks',
                    'old'
                );
            }

            // Folder click handling
            $('[data-link-type=folder]')
                .unbind('click')
                .click(function (event) {
                    if (event.which === 1) {
                        var folderId = $(this).attr('class');
                        self.updateContainerContent(
                            $(this).closest('.cont'),
                            folderId,
                            'leftToRight'
                        );
                    }
                });

            // Calculate gutter between containers
            for (var columns = Math.floor(screen.width / 202); columns > 0; columns--) {
                var spaceBetween = (screen.width - 202 * columns) / (columns - 1);
                if (spaceBetween > 30) break;
                if (spaceBetween > 20) {
                    gutterSize = spaceBetween;
                    break;
                }
            }

            // Apply layout with Masonry
            self.applyMasonry(gutterSize);

            // Hover indicator
            self.$elem.on('mouseenter', '.cont li', function () {
                if (!self._mouseDownOnBookmark && !self._mouseMoveOnDocument) {
                    $(this)
                        .parents('ul')
                        .children('.indicator')
                        .stop()
                        .animate({ top: $(this).position().top }, 200);
                }
            });
        });
    },

    updateContainerContent: function (container, folderId, direction) {
        var self = this;
        var locked = true;

        var originalHeight = $(container).height();
        var oldListHeight = $('ul:first', container).height();
        var indicatorTop = $('ul:first .indicator', container).css('top');

        // Create new list
        $(container).append(
            '<ul class="new"><div class="indicator" style="top: ' +
            indicatorTop +
            ';"></div></ul>'
        );

        chrome.bookmarks.getChildren(folderId + '', function (children) {
            var oldListOffset = -200;
            var animationDuration = 600;
            var easingType = 'easeInOutCubic';

            // Add child bookmarks/folders
            for (var i = 0; i < children.length; i++) {
                self._addBookmarkInContainer(children[i], container, 'new');
            }

            $('ul.new', container).css('position', 'absolute');

            if (direction === 'leftToRight') {
                $('ul.new', container).css('left', 200);
            } else if (direction === 'rightToLeft') {
                $('ul.new', container).css('left', -200);
                oldListOffset = 200;
            }

            $('ul.new', container)
                .css('top', 30)
                .animate({ left: 0 }, animationDuration, easingType);

            $('ul:first', container).animate(
                { left: oldListOffset },
                animationDuration,
                easingType,
                function () {
                    locked = false;
                    $('ul:first', container).remove();
                    $('.group_back', container).remove();

                    chrome.bookmarks.get(folderId + '', function (folderInfo) {
                        $('.group_title', container).html(
                            formatTitle(folderInfo[0].title, 23)
                        );

                        if (folderInfo[0].parentId !== '1' && folderInfo[0].id !== '2') {
                            // Add back button
                            $(container).append(
                                '<button class="group_back ' +
                                self._groupBackID +
                                '"><span class="hover"></span></button>'
                            );

                            $('.group_back.' + self._groupBackID).click(function (event) {
                                if (!locked && event.which === 1) {
                                    self.updateContainerContent(
                                        container,
                                        folderInfo[0].parentId,
                                        'rightToLeft'
                                    );
                                    locked = true;
                                }
                            });

                            self._groupBackID++;

                            $('.group_back', container).hover(
                                function () {
                                    $('span.hover', this).stop().fadeTo(200, 1);
                                },
                                function () {
                                    $('span.hover', this).stop().fadeTo(200, 0);
                                }
                            );
                        }
                    });
                }
            );

            // Adjust container heights
            var containerLeft = $(container).offset().left;
            var containerTop = $(container).offset().top;
            var containerId = $(container).attr('id');
            var newListHeight = $('ul.new', container).height();
            var newHeight = originalHeight - (oldListHeight - newListHeight);
            var heightDiff = originalHeight - newHeight;

            $(container).animate({ height: newHeight }, animationDuration, easingType);

            $('.cont').each(function () {
                if (
                    containerLeft === $(this).offset().left &&
                    containerTop < $(this).offset().top &&
                    containerId !== $(this).attr('id')
                ) {
                    $(this).animate(
                        {
                            top: parseInt($(this).css('top'), 10) - heightDiff
                        },
                        animationDuration,
                        easingType
                    );
                }
            });

            $('ul.new', container).removeClass('new');

            // Re-bind folder clicks
            $('[data-link-type=folder]')
                .unbind('click')
                .click(function (event) {
                    if (event.which === 1) {
                        var folderId = $(this).attr('class');
                        self.updateContainerContent(
                            $(this).closest('.cont'),
                            folderId,
                            'leftToRight'
                        );
                    }
                });
        });
    },

    _addBookmarkInContainer: function (bookmarkNode, container, type) {
        var html = '';

        if (bookmarkNode.url !== undefined) {
            // It's a link
            var title = formatTitle(bookmarkNode.title, 27);
            html =
                '<li data-bookmark-id="' +
                bookmarkNode.id +
                '" data-bookmark-index="' +
                bookmarkNode.index +
                '"><a href="' +
                bookmarkNode.url +
                '" target="' +
                localStorage.target +
                '" data-link-type="link">' +
                this.getFavicon(bookmarkNode.url) +
                title +
                '</a></li>';
        } else {
            // It's a folder
            html =
                '<li><a class="' +
                bookmarkNode.id +
                '" data-link-type="folder">' +
                this.getFavicon(bookmarkNode.url) +
                '<b>' +
                formatTitle(bookmarkNode.title, 21) +
                '</b></a><div class="bm-arrow-r"></div></li>';
        }

        if (type === 'old') {
            $('ul', container).append(html);
        } else if (type === 'new') {
            $('ul.new', container).append(html);
        }
    },

    _createLinksAloneContainer: function () {
        this.$elem.append(
            '<div class="cont" id="LinksAlone"><div class="group-header"><div class="group_title">Barre de favoris</div></div><ul><div class="indicator"></div></ul></div>'
        );
    },

    _createOtherBookmarksContainer: function () {
        this.$elem.append(
            '<div class="cont" id="OtherBookmarks"><div class="group-header"><div class="group_title">Autres favoris</div></div><ul><div class="indicator"></div></ul></div>'
        );
    },

    applyMasonry: function (gutterSize) {
        this.$elem.masonry({
            itemSelector: '.cont',
            isFitWidth: true,
            isAnimated: true,
            gutter: gutterSize
        });

        this.$elem.masonry('bindResize');

        $('.indicator', this.$elem).each(function () {
            $(this).css(
                'top',
                $(this).parents('.cont').children('ul').position().top + 16
            );
        });
    },

    getFavicon: function (url) {
        const favIconUrl = `chrome-extension://${chrome.runtime.id}/_favicon/?pageUrl=${encodeURIComponent(url)}&size=32`;

        return `<img class="favicon" src="${favIconUrl}" />`;
    }
};

$(document).ready(function () {
    BookmarksModule.construct($('#bookmarks-module'));
});
