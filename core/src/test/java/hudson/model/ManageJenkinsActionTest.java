/*
 * The MIT License
 *
 * Copyright (c) 2026, Jenkins project contributors
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in
 * all copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
 * THE SOFTWARE.
 */

package hudson.model;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.mockStatic;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Map;
import jenkins.model.Jenkins;
import org.junit.jupiter.api.Test;
import org.kohsuke.stapler.Stapler;
import org.kohsuke.stapler.StaplerRequest2;
import org.mockito.MockedStatic;

class ManageJenkinsActionTest {

    private final ManagementLink nodes = link("computer");
    private final ManagementLink updates = link("pluginManager");
    private final ManagementLink installed = link("pluginManager/installed");

    @Test
    void getSelectedLink() {
        assertEquals(nodes, selectedLinkFor("/jenkins/manage/computer"));
        assertEquals(nodes, selectedLinkFor("/jenkins/computer/queue/"));
        assertEquals(updates, selectedLinkFor("/jenkins/manage/pluginManager/"));
        assertEquals(installed, selectedLinkFor("/jenkins/manage/pluginManager/installed"));
        assertNull(selectedLinkFor("/jenkins/job/foo/"));
    }

    private ManagementLink selectedLinkFor(String uri) {
        StaplerRequest2 request = mock(StaplerRequest2.class);
        when(request.getContextPath()).thenReturn("/jenkins");
        when(request.getRequestURI()).thenReturn(uri);

        Jenkins jenkins = mock(Jenkins.class);
        when(jenkins.getCategorizedManagementLinks())
                .thenReturn(Map.of(ManagementLink.Category.CONFIGURATION, List.of(nodes, updates, installed)));

        try (MockedStatic<Stapler> stapler = mockStatic(Stapler.class);
             MockedStatic<Jenkins> jenkinsStatic = mockStatic(Jenkins.class)) {
            stapler.when(Stapler::getCurrentRequest2).thenReturn(request);
            jenkinsStatic.when(Jenkins::get).thenReturn(jenkins);
            return new ManageJenkinsAction().getSelectedLink();
        }
    }

    private static ManagementLink link(String urlName) {
        ManagementLink link = mock(ManagementLink.class);
        when(link.getUrlName()).thenReturn(urlName);
        return link;
    }
}
